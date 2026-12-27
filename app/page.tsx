import Link from 'next/link';
import Footer from '@/components/Footer';
import ComponentLiveStage from '@/components/ComponentLiveStage';
import {
  CATEGORIES,
  FACTORY_COMPONENTS,
  FACTORY_TEMPLATES,
  formatBytes,
  getComponentsByCategory,
} from '@/src/generated/catalog';

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h9M8.5 4l4 4-4 4" />
  </svg>
);

const CornerArrow = () => (
  <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 12L12 4M6 4h6v6" />
  </svg>
);

export default function Home() {
  const featured = FACTORY_COMPONENTS[0];
  const installExample = featured
    ? `npx shadcn@latest add @pixel-kit/${featured.folderName}-TS-TW`
    : 'npx shadcn@latest add @pixel-kit/<Component>-TS-TW';

  return (
    <main>
      <section className="hero">
        <div className="container">
          <div className="mast">
            <span className="mast-brand">Pixel Kit Registry</span>
            <span className="mast-mid">React 19 · TypeScript · Tailwind</span>
            <span>
              {FACTORY_COMPONENTS.length} {FACTORY_COMPONENTS.length === 1 ? 'part' : 'parts'} ·{' '}
              {FACTORY_TEMPLATES.length} {FACTORY_TEMPLATES.length === 1 ? 'template' : 'templates'}
            </span>
          </div>

          <div className="hero-grid">
            <div>
              <h1 className="display">
                Verified parts
                <br />
                for the <em>web.</em>
              </h1>
              <p className="hero-sub">
                Production-verified animated React components and full-page starter templates synced
                directly from <code>siiyad/pixel-kit-factory</code>. Every component ships in four
                variants with live prop controls and shadcn registry JSON endpoints.
              </p>
              <div className="lede-actions">
                <Link className="btn" href="/components">
                  Browse components <Arrow />
                </Link>
                <Link className="link-u" href="/templates">
                  View templates <CornerArrow />
                </Link>
              </div>
              <div className="mt-8 border-t border-[var(--line)] pt-3 font-mono text-xs text-[var(--muted)]">
                <span className="mr-3 uppercase tracking-widest text-[var(--muted-2)]">Install</span>
                <code className="text-[var(--ink)]">{installExample}</code>
              </div>
            </div>

            {featured ? (
              <figure className="stage-fig">
                <div className="stage-plate">
                  <span className="stage-live">Live</span>
                  <ComponentLiveStage
                    slug={featured.slug}
                    displayName={featured.displayName}
                    propsSchema={featured.propsSchema}
                    fallbackPreview={featured.previews[0]}
                    bare
                    bleed={featured.category === 'backgrounds'}
                  />
                </div>
                <figcaption className="stage-cap">
                  <span className="stage-name">{featured.displayName}</span>
                  <span className="stage-meta">
                    {featured.categoryLabel} · {featured.license}
                  </span>
                  <Link className="link-u stage-open" href={featured.href}>
                    Open <CornerArrow />
                  </Link>
                </figcaption>
              </figure>
            ) : (
              <div className="stage-plate flex flex-col items-center justify-center p-8 text-center">
                <p className="text-sm font-medium text-[#f6f3ec]">Awaiting first published component</p>
                <p className="mt-2 max-w-xs text-xs text-[#a6a198]">
                  Approved Draft PRs from pixel-kit-factory automatically populate this stage on the
                  next build.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="head">
            <div className="head-row">
              <h2>Categories</h2>
              <Link className="link-u" href="/docs">
                Full docs <Arrow />
              </Link>
            </div>
            <p className="head-note">
              Each shelf tracks verified entries from the factory registry. Categories with zero
              items stay clean and ready for future merges.
            </p>
          </div>

          <ol className="index-rows">
            {CATEGORIES.map((cat, i) => {
              const count = getComponentsByCategory(cat.slug).length;
              return (
                <li key={cat.slug}>
                  <Link href={`/docs/${cat.slug}`}>
                    <span className="ir-no">{String(i + 1).padStart(2, '0')}</span>
                    <span className="ir-name">{cat.label}</span>
                    <span className="ir-blurb">{cat.blurb}</span>
                    <span className="ir-count">
                      {count} {count === 1 ? 'item' : 'items'}
                    </span>
                    <CornerArrow />
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="head">
            <div className="head-row">
              <h2>Verified Components</h2>
              <Link className="link-u" href="/components">
                All components <Arrow />
              </Link>
            </div>
          </div>

          {FACTORY_COMPONENTS.length > 0 ? (
            <div className="c-grid">
              {FACTORY_COMPONENTS.map((c) => (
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
                      <span className="font-mono text-xs text-[#a6a198]">{c.displayName}</span>
                    )}
                  </div>
                  <Link className="c-hit" href={c.href} aria-label={`${c.displayName} — ${c.categoryLabel}`} />
                  <div className="c-foot" aria-hidden="true">
                    <b>{c.displayName}</b>
                    <span className="c-cat">{c.categoryLabel}</span>
                    <CornerArrow />
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="browse-empty">
              <p className="empty-title">No components published yet</p>
              <p className="empty-sub">Merge a component PR from pixel-kit-factory to see it here.</p>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="head">
            <div className="head-row">
              <h2>Starter Templates</h2>
              <Link className="link-u" href="/templates">
                All templates <Arrow />
              </Link>
            </div>
            <p className="head-note">
              Full-page modular websites built from verified registry components with downloadable
              standalone Vite starter archives.
            </p>
          </div>

          {FACTORY_TEMPLATES.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {FACTORY_TEMPLATES.map((t) => (
                <article
                  key={t.slug}
                  className="group overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--panel)] transition-colors hover:border-[var(--line-2)]"
                >
                  <Link href={t.href} className="block aspect-video overflow-hidden bg-[#060010]">
                    {t.previews[0] ? (
                      <img
                        src={t.previews[0]}
                        alt={`${t.displayName} desktop preview`}
                        className="h-full w-full object-cover object-top transition-opacity group-hover:opacity-90"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-mono text-xs text-[#a6a198]">
                        {t.displayName}
                      </div>
                    )}
                  </Link>
                  <div className="flex items-start justify-between gap-4 border-t border-[var(--line)] p-5">
                    <div className="min-w-0">
                      <Link href={t.href} className="text-base font-semibold tracking-tight hover:text-[var(--accent-ink)]">
                        {t.displayName}
                      </Link>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--muted)]">
                        {t.description}
                      </p>
                      <p className="mt-2 font-mono text-[10px] text-[var(--muted-2)]">
                        {t.sectionNames.length} sections · {t.license}
                        {t.zipSizeBytes > 0 ? ` · ZIP ${formatBytes(t.zipSizeBytes)}` : ''}
                      </p>
                    </div>
                    <Link
                      href={t.href}
                      className="shrink-0 rounded border border-[var(--line-2)] px-3 py-1.5 font-mono text-[11px] hover:border-[var(--ink)]"
                    >
                      Inspect
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="browse-empty">
              <p className="empty-title">No templates published yet</p>
              <p className="empty-sub">Approve a template PR from pixel-kit-factory to populate this shelf.</p>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
