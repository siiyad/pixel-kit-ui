import Link from 'next/link';
import { notFound } from 'next/navigation';
import Footer from '@/components/Footer';
import ART from '@/components/art';
import {
  CATEGORIES,
  getCategoryBySlug,
  getComponentsByCategory,
  type CategorySlug,
} from '@/src/generated/catalog';

export const dynamicParams = false;

type PageProps = { params: Promise<{ category: string }> };

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { category } = await params;
  const cat = getCategoryBySlug(category);
  if (!cat) return {};
  return {
    title: `${cat.label} Docs`,
    description: cat.blurb,
  };
}

export default async function DocsCategoryPage({ params }: PageProps) {
  const { category } = await params;
  const cat = getCategoryBySlug(category);
  if (!cat) notFound();

  const items = getComponentsByCategory(category);

  return (
    <>
      <main className="browse">
        <div className="container">
          <div className="crumb">
            <Link href="/docs">Docs</Link>
            <span>/</span>
            <span>{cat.label}</span>
          </div>

          <header className="browse-head">
            <div className="browse-head-main">
              <h1>{cat.label}</h1>
              <p className="section-sub">{cat.blurb}</p>
            </div>
            <dl className="browse-facts">
              <div>
                <dt>Items</dt>
                <dd>{items.length}</dd>
              </div>
              <div>
                <dt>Variants</dt>
                <dd>4 each</dd>
              </div>
            </dl>
          </header>

          {items.length > 0 ? (
            <div className="c-grid mt-8">
              {items.map((c) => (
                <article className="c-card" key={c.slug}>
                  <div className="c-tile">
                    {c.previews[0] ? (
                      <img
                        src={c.previews[0]}
                        alt={`${c.displayName} verified preview`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      ART[c.category as CategorySlug]
                    )}
                  </div>
                  <Link className="c-hit" href={c.href} aria-label={c.displayName} />
                  <div className="c-foot" aria-hidden="true">
                    <b>{c.displayName}</b>
                    <span className="c-cat">{c.license}</span>
                    <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4 12L12 4M6 4h6v6" />
                    </svg>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="browse-empty">
              <p className="empty-title">No components in {cat.label} yet.</p>
              <p className="empty-sub">
                Approved Draft PRs for {cat.factory} in pixel-kit-factory will automatically publish
                here.
              </p>
              <Link
                href="/components"
                className="mt-2 inline-flex h-9 items-center rounded-full bg-[var(--white-btn)] px-4 text-xs font-medium text-[var(--white-btn-ink)]"
              >
                Browse all components
              </Link>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
