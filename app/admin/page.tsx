import Link from 'next/link';
import { Package, ShoppingBag, Star } from 'lucide-react';
import { requireAdmin } from '@/lib/admin-auth';
import { defaultStorefrontContent, storefrontContentSchema } from '@/lib/storefront-content';
import ProductForm from './product-form';
import ProductAssistant from './product-assistant';
import ProductPublishControl from './product-publish-control';
import StorefrontEditor from './storefront-editor';
import CustomerReviewCard from './customer-review-card';
import { signOutAdmin } from './actions/products';
import { REVIEW_IMAGE_BUCKET } from '@/lib/review-shared';

export default async function AdminPage() {
  const { supabase, user, profile } = await requireAdmin();

  const [
    { count: productCount, error: countError },
    { data: products, error: productsError },
    { data: orderRows, error: ordersError },
    { data: contentRow, error: contentError },
    { data: reviewRows, error: reviewsError },
  ] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }),
    supabase.from('products')
      .select('id,name,slug,description,price_paise,compare_at_paise,active,created_at,color,pattern,fabric,wear_instructions,care_instructions,image_url,tags,categories(name)')
      .order('created_at', { ascending: false })
      .limit(12),
    supabase.from('orders')
      .select('id,order_number,status,payment_status,payment_method,total_paise,created_at,address_snapshot,order_items(product_name,quantity,unit_price_paise)')
      .order('created_at', { ascending: false })
      .limit(20),
    supabase.from('storefront_content').select('content').eq('id', 'homepage').maybeSingle(),
    supabase.from('reviews')
      .select('id,product_id,rating,image_path,published,created_at,products(name)')
      .not('image_path', 'is', null)
      .order('created_at', { ascending: false })
      .limit(12),
  ]);
  if (countError) throw new Error(`Could not load product count: ${countError.message}`);
  if (productsError) throw new Error(`Could not load products: ${productsError.message}`);

  let initialContent = defaultStorefrontContent;
  let contentSetupError: string | undefined;
  if (contentError) {
    contentSetupError = `Could not load saved homepage content: ${contentError.message}. Apply the latest Supabase schema before editing.`;
  } else if (contentRow) {
    const parsedContent = storefrontContentSchema.safeParse(contentRow.content);
    if (parsedContent.success) initialContent = parsedContent.data;
    else contentSetupError = `Saved homepage content needs attention: ${parsedContent.error.issues[0]?.message ?? 'invalid content'}.`;
  }

  let reviewSetupError = reviewsError
    ? `Could not load photo reviews: ${reviewsError.message}. Apply the latest Supabase migration to enable customer photos.`
    : '';
  const recentReviews: Array<{ id: string; productName: string; rating: number; published: boolean; createdAt: string; imageUrl: string }> = [];
  if (!reviewsError && reviewRows) {
    for (const review of reviewRows) {
      if (!review.image_path) continue;
      const { data: signedImage, error: imageError } = await supabase.storage
        .from(REVIEW_IMAGE_BUCKET)
        .createSignedUrl(review.image_path, 60 * 60);
      if (imageError) {
        reviewSetupError = `Could not load a customer photo: ${imageError.message}.`;
        break;
      }
      const productRelation = Array.isArray(review.products) ? review.products[0] : review.products;
      recentReviews.push({
        id: review.id,
        productName: productRelation?.name ?? 'Product',
        rating: review.rating,
        published: review.published,
        createdAt: review.created_at,
        imageUrl: signedImage.signedUrl,
      });
    }
  }

  const displayName = profile.full_name?.trim().split(/\s+/)[0] || 'Haniya';
  return (
    <main className="min-h-screen bg-[#f7f5f2] text-[#302823]">
      <section>
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e8e2dc] bg-white px-5 py-5 sm:px-8">
          <div>
            <Link href="/" className="font-serif text-xl tracking-[.14em]">ZAIRA <span className="text-[9px] uppercase tracking-[.3em]">Modesty</span></Link>
            <p className="mt-1 text-[10px] text-[#8b8179]">Good day, {displayName}. Manage the essentials from one place.</p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span className="hidden text-[10px] text-[#8b8179] sm:inline">{user.email}</span>
            <Link href="/" className="text-[9px] uppercase tracking-[.13em] underline underline-offset-4">View storefront ↗</Link>
            <form action={signOutAdmin}><button className="text-[9px] uppercase tracking-[.13em] underline underline-offset-4">Sign out</button></form>
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 md:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[.25em] text-[#b17d76]">Owner workspace</p>
              <h1 className="mt-2 font-serif text-4xl">Store dashboard</h1>
              <p className="mt-2 text-xs text-[#8b8179]">{productCount ?? 0} products in your catalogue</p>
            </div>
            <ProductForm />
          </div>

          <nav aria-label="Dashboard sections" className="mt-7 flex flex-wrap gap-2">
            <a href="#orders" className="border border-[#e8e2dc] bg-white px-4 py-2.5 text-[9px] uppercase tracking-[.12em]">Orders</a>
            <a href="#products" className="border border-[#e8e2dc] bg-white px-4 py-2.5 text-[9px] uppercase tracking-[.12em]">Products</a>
            <a href="#reviews" className="border border-[#e8e2dc] bg-white px-4 py-2.5 text-[9px] uppercase tracking-[.12em]">Photo reviews</a>
            <a href="#editor" className="border border-[#e8e2dc] bg-white px-4 py-2.5 text-[9px] uppercase tracking-[.12em]">Homepage editor</a>
          </nav>

          <ProductAssistant configured={Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)} />

          <section id="orders" className="mt-5 scroll-mt-24 border border-[#e8e2dc] bg-white p-5 sm:p-7">
            <div className="flex items-center gap-2">
              <ShoppingBag size={19} />
              <h2 className="font-serif text-2xl">Recent orders</h2>
            </div>
            <p className="mt-1 text-[10px] text-[#8b8179]">Paid orders are marked confirmed after server-side payment verification.</p>
            {ordersError ? (
              <p role="alert" className="mt-4 border border-[#e5c4ba] bg-[#fff7f4] p-3 text-xs leading-5 text-[#8d3f32]">
                Orders are unavailable. Apply the Supabase schema that creates the orders and payment tables.
              </p>
            ) : orderRows?.length ? (
              <div className="mt-5 divide-y divide-[#eee8e2]">
                {orderRows.map((order) => {
                  const address = order.address_snapshot ?? {};
                  const orderItems = Array.isArray(order.order_items) ? order.order_items : [];
                  return (
                    <article key={order.id} className="grid gap-3 py-5 sm:grid-cols-[1fr_auto]">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-serif text-lg">{order.order_number}</h3>
                          <span className={`px-2 py-1 text-[8px] uppercase tracking-[.1em] ${order.payment_status === 'paid' ? 'bg-[#edf4ee] text-[#47694d]' : 'bg-[#f4efe9] text-[#786d64]'}`}>
                            {order.payment_status === 'paid' ? 'Payment confirmed' : order.payment_status}
                          </span>
                          <span className="text-[9px] uppercase tracking-[.1em] text-[#8b8179]">{order.status}</span>
                        </div>
                        <p className="mt-2 text-[11px] text-[#786d64]">
                          {address.recipient_name} · {address.phone} · {address.email}
                        </p>
                        <p className="mt-1 text-[10px] text-[#8b8179]">
                          {address.line1}, {address.city}, {address.state} {address.pincode}
                        </p>
                        <ul className="mt-3 space-y-1 text-[10px] text-[#786d64]">
                          {orderItems.map((item, index) => (
                            <li key={`${order.id}-${index}`}>{item.product_name} × {item.quantity} · ₹{(item.unit_price_paise / 100).toLocaleString('en-IN')}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-sm">₹{(order.total_paise / 100).toLocaleString('en-IN')}</p>
                        <p className="mt-1 text-[9px] text-[#8b8179]">{new Date(order.created_at).toLocaleString('en-IN')}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-[#8b8179]">No orders have been placed yet.</p>
            )}
          </section>

          <section id="products" className="mt-5 scroll-mt-24 border border-[#e8e2dc] bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-serif text-2xl"><Package size={19} /> Product catalogue</h2>
                <p className="mt-1 text-[10px] text-[#8b8179]">Edit details, search tags and publication status.</p>
              </div>
              <span className="text-[10px] text-[#8b8179]">Latest 12 entries</span>
            </div>
            <div className="mt-5 divide-y divide-[#eee8e2]">
              {products?.length ? products.map((product) => {
                const category = product.categories?.[0]?.name ?? '';
                return (
                  <article key={product.id} className="flex flex-wrap items-start justify-between gap-4 py-5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">{product.name}</p>
                      <p className="mt-1 text-[10px] text-[#8b8179]">
                        {product.active ? 'Published' : 'Draft'} · {category || 'Uncategorised'} · ₹{(product.price_paise / 100).toLocaleString('en-IN')}
                      </p>
                      {[product.color, product.pattern, product.fabric].filter((value) => value.trim()).length > 0 && (
                        <p className="mt-1 break-words text-[10px] text-[#8b8179]">
                          {[product.color, product.pattern, product.fabric].filter((value) => value.trim()).join(' · ')}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {product.tags?.map((tag: string) => <span key={tag} className="bg-[#f4efe9] px-2 py-1 text-[9px] text-[#786d64]">#{tag}</span>)}
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <ProductForm product={{
                          id: product.id,
                          name: product.name,
                          slug: product.slug,
                          description: product.description,
                          price_paise: product.price_paise,
                          compare_at_paise: product.compare_at_paise,
                          category,
                          color: product.color,
                          pattern: product.pattern,
                          fabric: product.fabric,
                          wear_instructions: product.wear_instructions,
                          care_instructions: product.care_instructions,
                          image_url: product.image_url,
                          tags: product.tags ?? [],
                        }} />
                        <ProductPublishControl id={product.id} active={product.active} />
                      </div>
                    </div>
                    <span className="text-[10px] text-[#8b8179]">{new Date(product.created_at).toLocaleDateString('en-IN')}</span>
                  </article>
                );
              }) : <p className="py-10 text-center text-sm text-[#8b8179]">No products yet. Add your first product above.</p>}
            </div>
          </section>

          <details id="reviews" className="mt-5 scroll-mt-24 border border-[#e8e2dc] bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 sm:p-6">
              <span className="flex items-center gap-2 font-serif text-xl"><Star size={18} /> Customer photo reviews</span>
              <span className="text-[10px] text-[#8b8179]">Moderate recent submissions</span>
            </summary>
            <div className="border-t border-[#eee8e2] p-5 sm:p-7">
              <p className="text-[10px] text-[#8b8179]">Approve customer images before they appear on product pages.</p>
              {reviewSetupError && <p role="alert" className="mt-4 border border-[#e5c4ba] bg-[#fff7f4] p-3 text-xs leading-5 text-[#8d3f32]">{reviewSetupError}</p>}
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {recentReviews.map((review) => <CustomerReviewCard key={review.id} {...review} />)}
              </div>
              {!reviewSetupError && recentReviews.length === 0 && <p className="py-8 text-center text-xs text-[#8b8179]">No customer photo reviews have been submitted yet.</p>}
            </div>
          </details>

          <details id="editor" className="mt-5 scroll-mt-24 border border-[#e8e2dc] bg-white">
            <summary className="cursor-pointer list-none p-5 font-serif text-xl sm:p-6">Edit homepage content</summary>
            <div className="border-t border-[#eee8e2] p-2 sm:p-4">
              <StorefrontEditor initialContent={initialContent} setupError={contentSetupError} />
            </div>
          </details>
        </div>
      </section>
    </main>
  );
}
