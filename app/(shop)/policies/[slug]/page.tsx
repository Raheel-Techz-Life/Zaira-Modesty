import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getStorefrontContent } from '@/lib/storefront-content';
import { POLICY_LINKS, getPolicy } from '@/lib/policies';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const label = POLICY_LINKS.find((p) => p.slug === slug)?.label;
  return { title: label ? `${label} | Zaira Modesty` : 'Zaira Modesty' };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const content = await getStorefrontContent();
  const policy = getPolicy(slug, content);
  if (!policy) notFound();

  return (
    <main className="container-x grid gap-10 py-8 sm:py-14 lg:grid-cols-[220px_1fr]">
      <nav aria-label="Store policies" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:px-0">
        {POLICY_LINKS.map((p) => (
          <Link key={p.slug} href={`/policies/${p.slug}`} className={`chip lg:justify-start ${p.slug === slug ? 'chip-active' : ''}`}>{p.label}</Link>
        ))}
        <Link href="/contact" className="chip lg:justify-start">Contact us</Link>
      </nav>
      <article className="max-w-2xl">
        <p className="eyebrow">Store policy</p>
        <h1 className="h-display mt-3 text-[38px] sm:text-[52px]">{policy.title}</h1>
        <p className="mt-4 text-[16px] leading-8 text-cocoa-soft">{policy.intro}</p>
        <div className="mt-10 space-y-8">
          {policy.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-serif text-[24px] sm:text-[26px]">{section.heading}</h2>
              {section.body.map((paragraph) => <p key={paragraph.slice(0, 40)} className="mt-2 text-[15px] leading-7 text-muted">{paragraph}</p>)}
            </section>
          ))}
        </div>
        <p className="mt-12 border-t border-line pt-6 text-[13px] text-muted">Last updated {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}.</p>
      </article>
    </main>
  );
}
