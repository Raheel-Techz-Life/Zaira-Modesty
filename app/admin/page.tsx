export const dynamic = 'force-dynamic';

import { requireAdmin } from '@/lib/admin-auth';
import { isMissingColumnError, mapProductRow, PRODUCT_COLUMN_SETS, PRODUCT_COLUMNS } from '@/lib/catalog';
import { defaultStorefrontContent, mergeStorefrontContent } from '@/lib/storefront-content';
import { getPendingMigrationSql, supabaseSqlEditorUrl } from '@/lib/setup-sql';
import { REVIEW_IMAGE_BUCKET } from '@/lib/review-shared';
import AdminDashboard, { type AdminOrder, type AdminProduct, type AdminReview, type ShippingRule } from './admin-dashboard';

export const metadata = { title: 'Owner dashboard | Zaira Modesty' };

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase, viewer } = await requireAdmin();
  const params = await searchParams;
  const tab = typeof params.tab === 'string' ? params.tab : 'overview';

  const [productsRes, ordersRes, contentRes, reviewsRes, rulesRes, categoriesRes, profileColumnsRes] = await Promise.all([
    supabase.from('products').select(`${PRODUCT_COLUMNS},active`).order('created_at', { ascending: false }),
    supabase.from('orders')
      .select('id,order_number,status,payment_status,total_paise,shipping_paise,created_at,tracking_url,address_snapshot,user_id,order_items(product_id,product_name,variant_label,quantity,unit_price_paise)')
      .order('created_at', { ascending: false }).limit(100),
    supabase.from('storefront_content').select('content').eq('id', 'homepage').maybeSingle(),
    supabase.from('reviews').select('id,product_id,rating,image_path,published,created_at,products(name)')
      .not('image_path', 'is', null).order('created_at', { ascending: false }).limit(30),
    supabase.from('shipping_rules').select('id,pincode,state,city,shipping_fee_paise,active').order('pincode', { ascending: true, nullsFirst: true }),
    supabase.from('categories').select('name').order('name'),
    supabase.from('profiles').select('date_of_birth,gender').limit(1),
  ]);

  // Older schema fallback for products so the dashboard always opens.
  let schemaOutdated = Boolean(profileColumnsRes.error);
  let productRows: unknown[] = productsRes.data ?? [];
  if (productsRes.error) {
    schemaOutdated = true;
    for (const columns of PRODUCT_COLUMN_SETS.slice(1)) {
      const older = await supabase.from('products').select(`${columns},active`).order('created_at', { ascending: false });
      productRows = older.data ?? [];
      if (!isMissingColumnError(older.error)) break;
    }
  }
  const products: AdminProduct[] = productRows.flatMap((row) => {
    try {
      const r = row as { active?: boolean; featured?: boolean };
      return [{ ...mapProductRow(row), active: Boolean(r.active), featured: Boolean(r.featured) }];
    } catch { return []; }
  });

  const imageById = new Map(products.map((p) => [p.id, p.image]));
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  const orders: AdminOrder[] = (ordersRes.data ?? []).map((o) => {
    const a = (o.address_snapshot ?? {}) as Record<string, unknown>;
    return {
      id: o.id, orderNumber: o.order_number, status: o.status, paymentStatus: o.payment_status,
      totalPaise: o.total_paise, shippingPaise: o.shipping_paise, createdAt: o.created_at, trackingUrl: o.tracking_url ?? '',
      registered: Boolean(o.user_id),
      to: {
        name: text(a.recipient_name), phone: text(a.phone), email: text(a.email), line1: text(a.line1), line2: text(a.line2),
        city: text(a.city), state: text(a.state), pincode: text(a.pincode),
      },
      gift: a.is_gift ? { from: text(a.sender_name), phone: text(a.sender_phone), message: text(a.gift_message), hidePrices: a.hide_prices !== false } : null,
      items: (o.order_items ?? []).map((i) => ({
        name: i.product_name, size: i.variant_label ?? '', quantity: i.quantity, unitPricePaise: i.unit_price_paise, image: imageById.get(i.product_id ?? '') ?? '',
      })),
    };
  });

  let content = defaultStorefrontContent;
  if (contentRes.data) content = mergeStorefrontContent(contentRes.data.content);

  const reviews: AdminReview[] = [];
  for (const review of reviewsRes.data ?? []) {
    if (!review.image_path) continue;
    const { data: signed } = await supabase.storage.from(REVIEW_IMAGE_BUCKET).createSignedUrl(review.image_path, 3600);
    if (!signed) continue;
    const productRelation = (Array.isArray(review.products) ? review.products[0] : review.products) as { name?: string } | null;
    reviews.push({ id: review.id, productName: productRelation?.name ?? 'Product', rating: review.rating, published: review.published, createdAt: review.created_at, imageUrl: signed.signedUrl });
  }

  const rules: ShippingRule[] = (rulesRes.data ?? []).map((r) => ({
    id: r.id, pincode: r.pincode?.trim() ?? '', state: r.state ?? '', city: r.city ?? '', feePaise: r.shipping_fee_paise, active: r.active,
  }));

  return (
    <AdminDashboard
      migrationSql={schemaOutdated ? await getPendingMigrationSql() : ''}
      sqlEditorUrl={supabaseSqlEditorUrl()}
      tab={tab}
      stage={typeof params.stage === 'string' ? params.stage : undefined}
      openEdit={typeof params.edit === 'string' ? params.edit : undefined}
      openNew={typeof params.new === 'string' ? params.new : undefined}
      viewer={viewer}
      products={products}
      orders={orders}
      reviews={reviews}
      rules={rules}
      content={content}
      categories={(categoriesRes.data ?? []).map((c) => c.name)}
      schemaOutdated={schemaOutdated}
      assistantConfigured={Boolean(process.env.GEMINI_API_KEY?.trim())}
      razorpayConfigured={Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)}
      webhookConfigured={Boolean(process.env.RAZORPAY_WEBHOOK_SECRET)}
      serviceRoleConfigured={Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)}
    />
  );
}
