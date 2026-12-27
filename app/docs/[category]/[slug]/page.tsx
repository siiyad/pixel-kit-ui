import Link from 'next/link';
import { notFound } from 'next/navigation';
import Footer from '@/components/Footer';
import ComponentLiveStage from '@/components/ComponentLiveStage';
import ComponentCodePanel from '@/components/ComponentCodePanel';
import {
  FACTORY_COMPONENTS,
  getCategoryBySlug,
  getComponent,
  getComponentsByCategory,
} from '@/src/generated/catalog';

export const dynamicParams = false;

type PageProps = { params: Promise<{ category: string; slug: string }> };

export function generateStaticParams() {
  return FACTORY_COMPONENTS.map((c) => ({ category: c.category, slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { category, slug } = await params;
  const component = getComponent(category, slug);
  if (!component) return {};
  return {
    title: component.displayName,
    description: component.description,
    alternates: { canonical: component.href },
  };
}

export default async function ComponentDocsPage({ params }: PageProps) {
  const { category, slug } = await params;
  const component = getComponent(category, slug);
  if (!component) notFound();

  const cat = getCategoryBySlug(category);
  const siblings = getComponentsByCategory(category).filter((c) => c.slug !== component.slug);

  return (
    <>
      <main className="detail">
        <div className="container">
          <div className="crumb">
            <Link href="/docs">Docs</Link>
            <span>/</span>
            <Link href={`/docs/${category}`}>{cat?.label || category}</Link>
            <span>/</span>
            <span>{component.displayName}</span>
          </div>

          <div className="detail-head">
            <div>
              <h1>{component.displayName}</h1>
              <p className="detail-desc">{component.description}</p>
              <div className="detail-tags">
                <span className="badge-soft">{cat?.label || category}</span>
                <span className="badge-soft">{component.license}</span>
                <span className="badge-soft">{component.bundleKB.toFixed(2)} KB</span>
                {component.variants.map((v) => (
                  <span key={v} className="badge-soft">
                    {v}
                  </span>
                ))}
              </div>
            </div>
            {component.sourceUrl && (
              <a className="btn btn-ghost" href={component.sourceUrl} target="_blank" rel="noreferrer">
                Source reference ↗
              </a>
            )}
          </div>

          <div className="stage">
            <ComponentLiveStage
              slug={component.slug}
              displayName={component.displayName}
              propsSchema={component.propsSchema}
              fallbackPreview={component.previews[0]}
              bleed={component.category === 'backgrounds'}
            />
          </div>

          {component.previews.length > 0 && (
            <section className="mt-6">
              <h2 className="mb-3 font-mono text-xs uppercase tracking-widest text-[var(--muted-2)]">
                Verified Playwright Previews
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {component.previews.map((src) => {
                  const label = src.split('/').pop() || 'preview';
                  return (
                    <figure key={src} className="overflow-hidden rounded border border-[var(--line)] bg-[#060010]">
                      <img
                        src={src}
                        alt={`${component.displayName} ${label}`}
                        className="aspect-video w-full object-cover"
                        loading="lazy"
                      />
                      <figcaption className="border-t border-[var(--line)] px-3 py-1.5 font-mono text-[10px] text-[var(--muted-2)]">
                        {label}
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            </section>
          )}

          <div className="detail-grid">
            <ComponentCodePanel
              folderName={component.folderName}
              displayName={component.displayName}
              variants={component.variants}
              promptMd={component.promptMd}
            />

            <aside className="space-y-4">
              <div className="panel">
                <div className="panel-head">
                  <span>Details</span>
                </div>
                <div className="panel-body">
                  <div className="facts">
                    <div>
                      <span>Category</span>
                      <b>{cat?.label || category}</b>
                    </div>
                    <div>
                      <span>License</span>
                      <b>{component.license}</b>
                    </div>
                    <div>
                      <span>Bundle Size</span>
                      <b>{component.bundleKB.toFixed(2)} KB</b>
                    </div>
                    <div>
                      <span>Dependencies</span>
                      <b>{component.dependencies.length ? component.dependencies.join(', ') : 'None'}</b>
                    </div>
                    <div>
                      <span>Variants</span>
                      <b>{component.variants.join(' · ')}</b>
                    </div>
                  </div>
                  {component.attribution && (
                    <p className="side-note mt-3">Attribution: {component.attribution}</p>
                  )}
                </div>
              </div>

              {component.tags.length > 0 && (
                <div className="panel">
                  <div className="panel-head">
                    <span>Tags</span>
                  </div>
                  <div className="panel-body flex flex-wrap gap-1.5">
                    {component.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-[var(--line)] bg-[var(--chip)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {siblings.length > 0 && (
                <div className="panel">
                  <div className="panel-head">
                    <span>More in {cat?.label}</span>
                  </div>
                  <div className="panel-body space-y-1">
                    {siblings.slice(0, 8).map((s) => (
                      <Link
                        key={s.slug}
                        href={s.href}
                        className="flex items-center justify-between rounded px-2.5 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--chip)] hover:text-[var(--ink)]"
                      >
                        <span>{s.displayName}</span>
                        <span>→</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
