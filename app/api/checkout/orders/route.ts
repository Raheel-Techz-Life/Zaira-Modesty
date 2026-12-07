import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';

const checkoutSchema = z.object({
  items: z.array(z.object({
    id: z.string().uuid(),
    quantity: z.number().int().min(1).max(10),
  }).strict()).min(1).max(30),
  expectedSubtotalPaise: z.number().int().positive(),
  customer: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(254),
    phone: z.string().trim().regex(/^\+?[0-9]{10,15}$/),
    line1: z.string().trim().min(5).max(240),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    pincode: z.string().trim().regex(/^[0-9]{6}$/),
  }).strict(),
}).strict().superRefine((request, context) => {
  if (new Set(request.items.map((item) => item.id)).size !== request.items.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['items'], message: 'Remove duplicate items from your bag and try again.' });
  }
});

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || !process.env.RAZORPAY_WEBHOOK_SECRET) {
    throw new Error('Razorpay keys and webhook secret are not configured.');
  }
  return { keyId, client: new Razorpay({ key_id: keyId, key_secret: keySecret }) };
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && new URL(request.url).origin !== origin) {
    return NextResponse.json({ error: 'Checkout requests must come from this store.' }, { status: 403 });
  }
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL
    || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    || !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return NextResponse.json({ error: 'The store database is not configured for checkout.' }, { status: 503 });
  }
  let rawBody: string;
  let input: unknown;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: 'Could not read checkout details.' }, { status: 400 });
  }
  if (rawBody.length > 16000) return NextResponse.json({ error: 'Checkout details are too large.' }, { status: 413 });
  try {
    input = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Checkout details must be valid JSON.' }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check your contact and delivery details.' }, { status: 400 });
  }

  let razorpay: ReturnType<typeof getRazorpay>;
  try {
    razorpay = getRazorpay();
  } catch {
    return NextResponse.json({
      error: 'Checkout setup is incomplete. Configure Supabase, Razorpay keys, and the payment webhook secret.',
    }, { status: 503 });
  }

  const { items, customer, expectedSubtotalPaise } = parsed.data;

  try {
    const supabase = createAdminClient();
    const productIds = items.map((item) => item.id);
    const { data: products, error: productError } = await supabase
      .from('products')
      .select('id,name,price_paise,active')
      .eq('active', true)
      .in('id', productIds);
    if (productError) throw new Error('Could not validate the current catalogue.');
    if (!products || products.length !== items.length) {
      return NextResponse.json({ error: 'One or more items are no longer available. Refresh your bag and try again.' }, { status: 409 });
    }

    const { data: shippingRules, error: shippingError } = await supabase
      .from('shipping_rules')
      .select('pincode,state,city,prepaid_available,shipping_fee_paise,active')
      .eq('active', true);
    if (shippingError) throw new Error('Could not check delivery availability.');
    const matchingRules = (shippingRules ?? []).filter((rule) => (
      (!rule.pincode || rule.pincode.trim() === customer.pincode)
      && (!rule.state || rule.state.trim().toLowerCase() === customer.state.toLowerCase())
      && (!rule.city || rule.city.trim().toLowerCase() === customer.city.toLowerCase())
    ));
    const specificity = (rule: typeof matchingRules[number]) => (
      (rule.pincode ? 10000 : 0) + (rule.city ? 100 : 0) + (rule.state ? 10 : 0)
    );
    matchingRules.sort((left, right) => specificity(right) - specificity(left));
    if (matchingRules.length === 0) {
      return NextResponse.json({ error: 'Delivery is not configured for this PIN code. Please contact the store before placing an order.' }, { status: 400 });
    }
    if (matchingRules.length > 1 && specificity(matchingRules[0]) === specificity(matchingRules[1])) {
      return NextResponse.json({ error: 'The delivery rules for this address need an owner review before checkout.' }, { status: 503 });
    }
    const shippingRule = matchingRules[0];
    if (!shippingRule.prepaid_available) {
      return NextResponse.json({ error: 'Prepaid delivery is not available for this address.' }, { status: 400 });
    }
    const shippingPaise = shippingRule.shipping_fee_paise;
    if (!Number.isSafeInteger(shippingPaise) || shippingPaise < 0) {
      throw new Error('The delivery fee for this address is invalid.');
    }

    const productsById = new Map(products.map((product) => [product.id, product]));
    const subtotalPaise = items.reduce((total, item) => {
      const product = productsById.get(item.id);
      if (!product || !Number.isSafeInteger(product.price_paise) || product.price_paise < 1) return Number.NaN;
      return total + product.price_paise * item.quantity;
    }, 0);
    if (!Number.isSafeInteger(subtotalPaise)) throw new Error('The catalogue contains an invalid price.');
    if (subtotalPaise !== expectedSubtotalPaise) {
      return NextResponse.json({ error: 'A product price changed. Refresh checkout and review the updated total.' }, { status: 409 });
    }

    const totalPaise = subtotalPaise + shippingPaise;
    if (!Number.isSafeInteger(totalPaise) || totalPaise < 100) {
      return NextResponse.json({ error: 'The order total is below the payment provider minimum.' }, { status: 400 });
    }

    const orderNumber = `ZM-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const providerOrder = await razorpay.client.orders.create({
      amount: totalPaise,
      currency: 'INR',
      receipt: orderNumber,
    });

    const { data: order, error: orderError } = await supabase.from('orders').insert({
      order_number: orderNumber,
      status: 'pending',
      payment_status: 'unpaid',
      payment_method: 'razorpay',
      subtotal_paise: subtotalPaise,
      shipping_paise: shippingPaise,
      cod_fee_paise: 0,
      total_paise: totalPaise,
      address_snapshot: {
        recipient_name: customer.name,
        email: customer.email,
        phone: customer.phone,
        line1: customer.line1,
        city: customer.city,
        state: customer.state,
        pincode: customer.pincode,
        country: 'India',
      },
    }).select('id').single();
    if (orderError || !order) throw new Error('Could not save your order. Please try again.');

    const { error: itemsError } = await supabase.from('order_items').insert(items.map((item) => {
      const product = productsById.get(item.id)!;
      return {
        order_id: order.id,
        product_id: product.id,
        product_name: product.name,
        unit_price_paise: product.price_paise,
        quantity: item.quantity,
      };
    }));
    if (itemsError) {
      const { error: cleanupError } = await supabase.from('orders').delete().eq('id', order.id);
      if (cleanupError) console.error('Could not remove the incomplete order.', cleanupError);
      throw new Error('Could not save the order items. Please try again.');
    }

    const { error: paymentError } = await supabase.from('payments').insert({
      order_id: order.id,
      provider: 'razorpay',
      provider_order_id: providerOrder.id,
      amount_paise: totalPaise,
      status: 'created',
    });
    if (paymentError) {
      const { error: cleanupError } = await supabase.from('orders').delete().eq('id', order.id);
      if (cleanupError) console.error('Could not remove the order with no payment record.', cleanupError);
      throw new Error('Could not prepare the payment. Please try again.');
    }

    return NextResponse.json({
      keyId: razorpay.keyId,
      providerOrderId: providerOrder.id,
      orderId: order.id,
      orderNumber,
      subtotalPaise,
      amountPaise: totalPaise,
      shippingPaise,
      items: items.map((item) => {
        const product = productsById.get(item.id)!;
        return {
          id: product.id,
          name: product.name,
          unitPricePaise: product.price_paise,
          quantity: item.quantity,
        };
      }),
    });
  } catch (error) {
    console.error('Checkout order creation failed.', error);
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Could not prepare your order. Please try again.',
    }, { status: 500 });
  }
}
