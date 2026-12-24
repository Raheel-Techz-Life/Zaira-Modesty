import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type SavedAddress = {
  id: string; label: string; recipientName: string; phone: string; line1: string; line2: string;
  landmark: string; city: string; state: string; pincode: string; isDefault: boolean;
};

export type CustomerOrder = {
  id: string; orderNumber: string; status: string; paymentStatus: string; totalPaise: number;
  shippingPaise: number; createdAt: string; trackingUrl: string | null;
  items: { name: string; size?: string; quantity: number; unitPricePaise: number; image?: string; slug?: string }[];
  address: Record<string, string>;
};

export async function getSavedAddresses(userId: string): Promise<SavedAddress[]> {
  const supabase = await createClient();
  let { data, error } = await supabase.from('addresses').select('*').eq('user_id', userId)
    .order('is_default', { ascending: false }).order('created_at', { ascending: false });
  if (error) ({ data, error } = await supabase.from('addresses').select('*').eq('user_id', userId).order('created_at', { ascending: false }));
  if (error) return [];
  return (data ?? []).map((a) => ({
    id: a.id, label: a.label ?? 'Home', recipientName: a.recipient_name, phone: a.phone, line1: a.line1,
    line2: a.line2 ?? '', landmark: a.landmark ?? '', city: a.city, state: a.state, pincode: String(a.pincode).trim(),
    isDefault: Boolean(a.is_default),
  }));
}

export async function getCustomerOrders(userId: string): Promise<CustomerOrder[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('orders')
    .select('id,order_number,status,payment_status,total_paise,shipping_paise,created_at,tracking_url,address_snapshot,order_items(product_name,variant_label,quantity,unit_price_paise,products(image_url,slug))')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) {
    console.error('Could not load customer orders.', error);
    return [];
  }
  return (data ?? []).map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    status: o.status,
    paymentStatus: o.payment_status,
    totalPaise: o.total_paise,
    shippingPaise: o.shipping_paise,
    createdAt: o.created_at,
    trackingUrl: o.tracking_url,
    address: (o.address_snapshot ?? {}) as Record<string, string>,
    items: (o.order_items ?? []).map((i) => {
      const product = (Array.isArray(i.products) ? i.products[0] : i.products) as { image_url?: string; slug?: string } | null;
      return { name: i.product_name, size: i.variant_label ?? undefined, quantity: i.quantity, unitPricePaise: i.unit_price_paise, image: product?.image_url || undefined, slug: product?.slug };
    }),
  }));
}
