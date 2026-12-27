import Link from 'next/link';
import { notFound } from 'next/navigation';
import Footer from '@/components/Footer';
import ComponentLiveStage from '@/components/ComponentLiveStage';
import DetailCode from '@/components/DetailCode';
import ART from '@/components/art';
import {
  FACTORY_COMPONENTS,
  getCategoryBySlug,
  getComponent,
  getComponentsByCategory,
  type CategorySlug,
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
  const idx = FACTORY_COMPONENTS.findIndex((c) => c.slug === component.slug);
  const prev = FACTORY_COMPONENTS[(idx - 1 + FACTORY_COMPONENTS.length) % FACTORY_COMPONENTS.length];
  const next = FACTORY_COMPONENTS[(idx + 1) % FACTORY_COMPONENTS.length];
  const factoryFolderUrl = `https://github.com/siiyad/pixel-kit-factory/tree/main/registry/components/${component.factoryCategory}/${component.folderName}`;

  return (
    <>
      <main className="detail">
        <div className="container">
          <div className="crumb">
            <Link href="/components">All components</Link>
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
                <span className="badge-soft">{component.license}</span>
                <span className="badge-soft">{cat?.label || category}</span>
                <span className="badge-soft">{component.bundleKB.toFixed(2)} KB</span>
                <span className="badge-soft">{component.variants.join(' · ')}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a className="btn btn-ghost" href={factoryFolderUrl} target="_blank" rel="noreferrer">
                Factory source ↗
              </a>
              {component.sourceUrl && (
                <a className="btn btn-ghost" href={component.sourceUrl} target="_blank" rel="noreferrer">
                  Upstream ↗
                </a>
              )}
            </div>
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
            <div>
              <DetailCode
                folderName={component.folderName}
                displayName={component.displayName}
                factoryCategory={component.factoryCategory}
                variants={component.variants}
                promptMd={component.promptMd}
                dependencies={component.dependencies}
              />
            </div>

            <aside className="detail-side space-y-4">
              <div className="panel side-card">
                <div className="panel-head">
                  <span>Details</span>
                </div>
                <div className="panel-body">
                  <div className="facts">
                    <div>
                      <span>Category</span>
                      <b>{cat?.label || component.factoryCategory}</b>
                    </div>
                    <div>
                      <span>Folder</span>
                      <b>{component.folderName}</b>
                    </div>
                    <div>
                      <span>Flavors</span>
                      <b>TS / JS · TW / CSS</b>
                    </div>
                    <div>
                      <span>Bundle</span>
                      <b>{component.bundleKB.toFixed(2)} KB</b>
                    </div>
                    <div>
                      <span>License</span>
                      <b>{component.license}</b>
                    </div>
                    <div>
                      <span>Dependencies</span>
                      <b>{component.dependencies.length ? component.dependencies.join(', ') : 'None'}</b>
                    </div>
                    {component.attribution && (
                      <div>
                        <span>Attribution</span>
                        <b>{component.attribution}</b>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="panel side-card">
                <div className="panel-head">
                  <span>AI &amp; Registry</span>
                </div>
                <div className="panel-body side-list" style={{ marginTop: 0 }}>
                  <Link href="/docs/mcp">
                    Connect via MCP<span>↗</span>
                  </Link>
                  <a href={`/r/${component.folderName}-TS-TW.json`} target="_blank" rel="noreferrer">
                    TS-TW JSON<span>↗</span>
                  </a>
                  <a href="/llms.txt" target="_blank" rel="noreferrer">
                    llms.txt<span>↗</span>
                  </a>
                </div>
              </div>

              {siblings.length > 0 && (
                <div className="panel side-card side-more">
                  <div className="panel-head">
                    <span>More {cat?.label}</span>
                  </div>
                  <div className="panel-body side-list" style={{ marginTop: 0 }}>
                    {siblings.slice(0, 7).map((c) => (
                      <Link key={c.slug} href={c.href}>
                        {c.displayName}
                        <span>→</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>

          {FACTORY_COMPONENTS.length > 1 && prev && next && (
            <div className="pager">
              <Link href={prev.href}>← {prev.displayName}</Link>
              <Link href={next.href}>{next.displayName} →</Link>
            </div>
          )}

          {siblings.length > 0 && (
            <div className="related">
              <h2>Related</h2>
              <div className="rel-grid">
                {siblings.slice(0, 4).map((c) => (
                  <Link className="c-card" key={c.slug} href={c.href}>
                    <div className="c-tile">
                      {c.previews[0] ? (
                        <img
                          src={c.previews[0]}
                          alt={`${c.displayName} preview`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        ART[c.category as CategorySlug]
                      )}
                    </div>
                    <span className="c-foot">
                      <b>{c.displayName}</b>
                      <span className="c-cat">{c.categoryLabel}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
