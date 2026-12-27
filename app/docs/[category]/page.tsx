import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
  CATEGORIES,
  getCategoryBySlug,
  getComponentsByCategory,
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
    <main className="mx-auto min-h-dvh w-full max-w-[1180px] px-4 pt-24 pb-24 sm:px-6 md:pt-28">
      <Link
        href="/docs"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium transition-opacity hover:opacity-80"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Docs
      </Link>

      <header className="mt-4 mb-8">
        <h1
          className="text-3xl font-semibold tracking-[-0.025em] sm:text-4xl"
          style={{ color: 'var(--text-primary)' }}
        >
          {cat.label}
        </h1>
        <p className="mt-2 max-w-2xl text-sm" style={{ color: 'var(--text-secondary)' }}>
          {cat.blurb}
        </p>
      </header>

      {items.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <Link key={c.slug} href={c.href} className="lg-card block">
              <div className="aspect-[16/10] w-full overflow-hidden" style={{ background: 'var(--canvas)' }}>
                {c.previews[0] && (
                  <img
                    src={c.previews[0]}
                    alt={c.displayName}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                )}
              </div>
              <div className="flex items-center justify-between px-5 py-4">
                <div className="min-w-0">
                  <h2 className="truncate text-[14.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {c.displayName}
                  </h2>
                  <p className="mt-0.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                    {c.license}
                  </p>
                </div>
                <span className="tnum font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {c.bundleKB.toFixed(1)} KB
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div
          className="flex min-h-[260px] flex-col items-center justify-center rounded-[26px] px-6 text-center"
          style={{
            background: 'var(--glass-subtle)',
            border: '1px solid var(--rim)',
          }}
        >
          <p className="text-base font-medium" style={{ color: 'var(--text-primary)' }}>
            No entries in {cat.label} yet
          </p>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Verified releases in this category will appear here automatically.
          </p>
          <Link href="/library" className="lg-btn lg-btn-pill mt-5">
            Browse Library
          </Link>
        </div>
      )}
    </main>
  );
}
