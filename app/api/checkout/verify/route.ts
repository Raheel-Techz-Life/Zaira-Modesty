import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { verifyRazorpaySignature } from '@/lib/razorpay-signatures';
import { createAdminClient } from '@/lib/supabase/admin';

const verificationSchema = z.object({
  orderId: z.string().uuid(),
  providerOrderId: z.string().min(5).max(100),
  paymentId: z.string().min(5).max(100),
  signature: z.string().length(64),
}).strict();

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && new URL(request.url).origin !== origin) {
    return NextResponse.json({ error: 'Payment verification must come from this store.' }, { status: 403 });
  }
  let rawBody: string;
  let input: unknown;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: 'Could not read payment verification details.' }, { status: 400 });
  }
  if (rawBody.length > 4000) {
    return NextResponse.json({ error: 'Payment verification details are too large.' }, { status: 413 });
  }
  try {
    input = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Payment verification details are invalid.' }, { status: 400 });
  }
  const parsed = verificationSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: 'Payment verification details are invalid.' }, { status: 400 });

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return NextResponse.json({ error: 'Payment verification is not configured.' }, { status: 503 });
  }

  try {
    const supabase = createAdminClient();
    const { data: payment, error: paymentLookupError } = await supabase.from('payments')
      .select('order_id,amount_paise,status')
      .eq('provider_order_id', parsed.data.providerOrderId)
      .single();
    if (paymentLookupError || !payment || payment.order_id !== parsed.data.orderId) {
      return NextResponse.json({ error: 'This payment does not match the order.' }, { status: 400 });
    }

    if (!verifyRazorpaySignature(
      `${parsed.data.providerOrderId}|${parsed.data.paymentId}`,
      parsed.data.signature,
      keySecret,
    )) {
      return NextResponse.json({ error: 'The payment signature could not be verified.' }, { status: 400 });
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const providerPayment = await razorpay.payments.fetch(parsed.data.paymentId);
    if (
      providerPayment.order_id !== parsed.data.providerOrderId
      || providerPayment.amount !== payment.amount_paise
      || providerPayment.currency !== 'INR'
      || providerPayment.status !== 'captured'
    ) {
      return NextResponse.json({ error: 'The payment has not been captured for this order.' }, { status: 409 });
    }

    const { data: order, error: orderLookupError } = await supabase.from('orders')
      .select('id,order_number,payment_status')
      .eq('id', payment.order_id)
      .single();
    if (orderLookupError || !order) throw new Error('Could not load the matching order.');

    if (order.payment_status !== 'paid') {
      const { error: paymentUpdateError } = await supabase.from('payments').update({
        provider_payment_id: parsed.data.paymentId,
        signature_verified: true,
        status: 'captured',
      }).eq('provider_order_id', parsed.data.providerOrderId);
      if (paymentUpdateError) throw new Error('Could not save the verified payment.');

      const { error: orderUpdateError } = await supabase.from('orders').update({
        payment_status: 'paid',
        status: 'confirmed',
      }).eq('id', order.id);
      if (orderUpdateError) throw new Error('Payment was verified, but the order status could not be updated. Contact the store owner.');
    }

    return NextResponse.json({ orderNumber: order.order_number, confirmed: true });
  } catch (error) {
    console.error('Razorpay payment verification failed.', error);
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Could not verify the payment.',
    }, { status: 500 });
  }
}
