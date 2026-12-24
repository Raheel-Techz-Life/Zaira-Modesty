export const dynamic = 'force-dynamic';

import { notFound } from 'next/navigation';
import AdminDashboard, { type AdminOrder, type AdminProduct, type ShippingRule } from '../admin/admin-dashboard';
import { getPublishedProducts } from '@/lib/catalog';
import { getStorefrontContent } from '@/lib/storefront-content';
import { isDemoSession } from '@/lib/demo';

export const metadata = { title: 'Owner demo | Zaira Modesty', robots: { index: false, follow: false } };

/** Read-only owner dashboard preview with sample orders. Only reachable after /owner-demo/enter?key=… */
export default async function OwnerDemoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await isDemoSession())) notFound();
  const params = await searchParams;
  const [catalogue, content] = await Promise.all([getPublishedProducts(), getStorefrontContent()]);

  // Real public catalogue if there is one, otherwise a few sample products.
  const products: AdminProduct[] = catalogue.length
    ? catalogue.map((p) => ({ ...p, active: true, featured: false }))
    : [];
  const pick = (i: number) => catalogue[i % Math.max(catalogue.length, 1)];
  const img = (i: number) => pick(i)?.image ?? '/images/abaya-placeholder.svg';
  const name = (i: number, fallback: string) => pick(i)?.name ?? fallback;
  const now = Date.now();
  const to = { name: 'Ayesha Khan', phone: '9876543210', email: 'ayesha@example.com', line1: '12, Rose Apartments, MG Road', line2: 'Near City Mall', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' };
  const base = { shippingPaise: 0, trackingUrl: '', registered: true };
  const orders: AdminOrder[] = [
    { ...base, id: '00000000-0000-4000-8000-000000000001', orderNumber: 'ZM-DEMO-1042', status: 'confirmed', paymentStatus: 'paid', totalPaise: 649700, createdAt: new Date(now - 36e5).toISOString(), to,
      gift: { from: 'Sara Khan', phone: '9988776655', message: 'Eid Mubarak Ammi! Love you', hidePrices: true },
      items: [{ name: name(0, 'Classic Nida Abaya — Onyx'), size: '56', quantity: 1, unitPricePaise: 249900, image: img(0) }, { name: name(1, 'Chiffon Hijab — Onyx'), quantity: 1, unitPricePaise: 49900, image: img(1) }, { name: name(2, 'Eid Gift Box'), quantity: 1, unitPricePaise: 349900, image: img(2) }] },
    { ...base, id: '00000000-0000-4000-8000-000000000002', orderNumber: 'ZM-DEMO-1041', status: 'confirmed', paymentStatus: 'paid', totalPaise: 299900, createdAt: new Date(now - 9e6).toISOString(), to: { ...to, name: 'Fatima S.', city: 'Hyderabad', state: 'Telangana', pincode: '500001' }, gift: null,
      items: [{ name: name(3, 'Open Crepe Abaya — Sand'), size: '54', quantity: 1, unitPricePaise: 299900, image: img(3) }] },
    { ...base, id: '00000000-0000-4000-8000-000000000003', orderNumber: 'ZM-DEMO-1039', status: 'packed', paymentStatus: 'paid', totalPaise: 499800, createdAt: new Date(now - 9e7).toISOString(), to: { ...to, name: 'Mariam R.' }, gift: null,
      items: [{ name: name(4, 'Classic Nida Abaya — Onyx'), size: '58', quantity: 2, unitPricePaise: 249900, image: img(4) }] },
    { ...base, id: '00000000-0000-4000-8000-000000000004', orderNumber: 'ZM-DEMO-1031', status: 'shipped', paymentStatus: 'paid', totalPaise: 199900, createdAt: new Date(now - 26e7).toISOString(), trackingUrl: 'https://example.com/track', to: { ...to, name: 'Zoya A.' }, gift: null,
      items: [{ name: name(5, 'Everyday Jersey Abaya — Mocha'), size: 'L', quantity: 1, unitPricePaise: 199900, image: img(5) }] },
  ];
  const rules: ShippingRule[] = [{ id: '00000000-0000-4000-8000-0000000000ff', pincode: '', state: '', city: '', feePaise: 6000, active: true }];

  return (
    <AdminDashboard demo migrationSql="" sqlEditorUrl="" tab={typeof params.tab === 'string' ? params.tab : 'overview'} stage={typeof params.stage === 'string' ? params.stage : undefined}
      viewer={{ id: 'demo', email: 'demo@zairamodesty', name: 'Haniya', avatarUrl: '', phone: '', birthday: '', gender: '', isAdmin: true }}
      products={products} orders={orders} reviews={[]} rules={rules} content={content} categories={[...new Set(products.map((p) => p.category))]}
      schemaOutdated={false} assistantConfigured={false} razorpayConfigured webhookConfigured serviceRoleConfigured />
  );
}
