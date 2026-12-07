import { NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyRazorpaySignature } from '@/lib/razorpay-signatures';
import { createAdminClient } from '@/lib/supabase/admin';

const webhookSchema = z.object({
  event: z.string(),
  payload: z.object({
    payment: z.object({
      entity: z.object({
        id: z.string(),
        order_id: z.string(),
        amount: z.number().int(),
        currency: z.string(),
        status: z.string(),
      }),
    }).optional(),
  }),
}).passthrough();

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = request.headers.get('x-razorpay-signature') ?? '';
  if (!secret) return NextResponse.json({ error: 'Payment webhook is not configured.' }, { status: 503 });

  const rawBody = await request.text();
  if (rawBody.length > 100000) return NextResponse.json({ error: 'Webhook payload is too large.' }, { status: 413 });
  if (!verifyRazorpaySignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: 'Webhook signature is invalid.' }, { status: 400 });
  }

  let input: unknown;
  try {
    input = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Webhook payload is invalid.' }, { status: 400 });
  }
  const parsed = webhookSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: 'Webhook payload is invalid.' }, { status: 400 });

  const payment = parsed.data.payload.payment?.entity;
  if (!payment || !['payment.captured', 'payment.failed'].includes(parsed.data.event)) {
    return NextResponse.json({ received: true });
  }

  try {
    const supabase = createAdminClient();
    const { data: localPayment, error: lookupError } = await supabase.from('payments')
      .select('order_id,amount_paise')
      .eq('provider_order_id', payment.order_id)
      .maybeSingle();
    if (lookupError) throw new Error('Could not look up the payment record.');
    if (!localPayment) return NextResponse.json({ received: true, ignored: true });

    if (payment.amount !== localPayment.amount_paise || payment.currency !== 'INR') {
      return NextResponse.json({ error: 'Payment amount does not match the order.' }, { status: 400 });
    }

    const captured = parsed.data.event === 'payment.captured' && payment.status === 'captured';
    const { error: paymentUpdateError } = await supabase.from('payments').update({
      provider_payment_id: payment.id,
      signature_verified: true,
      status: captured ? 'captured' : 'failed',
    }).eq('provider_order_id', payment.order_id);
    if (paymentUpdateError) throw new Error('Could not update the payment record.');

    if (captured) {
      const { error: orderUpdateError } = await supabase.from('orders').update({
        payment_status: 'paid',
        status: 'confirmed',
      }).eq('id', localPayment.order_id);
      if (orderUpdateError) throw new Error('Could not confirm the paid order.');
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Razorpay webhook processing failed.', error);
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
