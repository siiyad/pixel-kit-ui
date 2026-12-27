import Link from 'next/link';
import { Download, ExternalLink } from 'lucide-react';
import Footer from '@/components/Footer';
import { FACTORY_TEMPLATES, formatBytes } from '@/src/generated/catalog';

export const metadata = {
  title: 'Templates',
  description: 'Modular full-page starter templates composed from verified Pixel Kit components.',
};

export default function TemplatesPage() {
  return (
    <>
      <main className="browse">
        <div className="container">
          <header className="browse-head">
            <div className="browse-head-main">
              <h1>Templates</h1>
              <p className="section-sub">
                Full-page responsive templates synced from <code>siiyad/pixel-kit-factory</code>,
                complete with X-Ray section source code, live previews, and build-time standalone
                Vite starter ZIP archives.
              </p>
            </div>
            <dl className="browse-facts">
              <div>
                <dt>Templates</dt>
                <dd>{FACTORY_TEMPLATES.length}</dd>
              </div>
              <div>
                <dt>Stack</dt>
                <dd>React 19</dd>
              </div>
              <div>
                <dt>Format</dt>
                <dd>ZIP + X-Ray</dd>
              </div>
            </dl>
          </header>

          {FACTORY_TEMPLATES.length > 0 ? (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {FACTORY_TEMPLATES.map((tpl) => (
                <article
                  key={tpl.slug}
                  className="flex flex-col overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--panel)] transition-colors hover:border-[var(--line-2)]"
                >
                  <Link href={tpl.href} className="block aspect-video overflow-hidden bg-[#060010]">
                    {tpl.previews[0] ? (
                      <img
                        src={tpl.previews[0]}
                        alt={`${tpl.displayName} desktop screenshot`}
                        className="h-full w-full object-cover object-top"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-mono text-xs text-[#a6a198]">
                        {tpl.displayName}
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col gap-4 border-t border-[var(--line)] p-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="badge-soft">{tpl.license}</span>
                        <span className="badge-soft">{tpl.sectionNames.length} sections</span>
                        <span className="badge-soft">{tpl.bundleKB.toFixed(1)} KB</span>
                      </div>
                      <h2 className="mt-3 text-xl font-semibold tracking-tight">
                        <Link href={tpl.href} className="hover:text-[var(--accent-ink)]">
                          {tpl.displayName}
                        </Link>
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
                        {tpl.description}
                      </p>
                    </div>

                    {tpl.usedComponents.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {tpl.usedComponents.map((slug) => (
                          <span
                            key={slug}
                            className="rounded border border-[var(--line)] bg-[var(--chip)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]"
                          >
                            {slug}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                      <Link
                        href={tpl.href}
                        className="inline-flex items-center justify-center rounded bg-[var(--white-btn)] px-4 py-2 text-xs font-semibold text-[var(--white-btn-ink)] transition-colors hover:bg-[var(--purple)] hover:text-[#121110]"
                      >
                        Inspect template
                      </Link>
                      <a
                        href={tpl.previewHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded border border-[var(--line-2)] px-3 py-2 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                      >
                        Preview <ExternalLink className="h-3 w-3" />
                      </a>
                      {tpl.downloadUrl && (
                        <a
                          href={tpl.downloadUrl}
                          download
                          className="ml-auto inline-flex items-center gap-1.5 rounded border border-[var(--line-2)] px-3 py-2 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--ink)]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {formatBytes(tpl.zipSizeBytes)}
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="browse-empty">
              <p className="empty-title">No verified templates have been published yet.</p>
              <p className="empty-sub">
                Approve a template Draft PR from pixel-kit-factory to populate this marketplace.
              </p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
