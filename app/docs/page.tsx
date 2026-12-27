import Link from 'next/link';
import Footer from '@/components/Footer';
import {
  CATEGORIES,
  FACTORY_COMPONENTS,
  FACTORY_TEMPLATES,
  SITE_URL,
  getComponentsByCategory,
} from '@/src/generated/catalog';

export const metadata = {
  title: 'Documentation',
  description: 'Registry setup, 4-variant shadcn installation, and component documentation.',
};

export default function DocsIndexPage() {
  const registryConfig = JSON.stringify(
    {
      $schema: 'https://ui.shadcn.com/schema/registry.json',
      registries: {
        '@pixel-kit': `${SITE_URL}/r/{name}.json`,
      },
    },
    null,
    2,
  );

  return (
    <>
      <main className="browse">
        <div className="container space-y-12">
          <header className="browse-head">
            <div className="browse-head-main">
              <h1>Documentation</h1>
              <p className="section-sub">
                Install verified Pixel Kit components via the shadcn CLI in TypeScript or
                JavaScript, styled with Tailwind CSS or standalone CSS stylesheets.
              </p>
            </div>
            <dl className="browse-facts">
              <div>
                <dt>Components</dt>
                <dd>{FACTORY_COMPONENTS.length}</dd>
              </div>
              <div>
                <dt>Templates</dt>
                <dd>{FACTORY_TEMPLATES.length}</dd>
              </div>
              <div>
                <dt>Endpoints</dt>
                <dd>JSON</dd>
              </div>
            </dl>
          </header>

          <section className="grid gap-6 md:grid-cols-2">
            <div className="panel">
              <div className="panel-head">
                <span className="font-mono text-xs">components.json</span>
              </div>
              <div className="panel-body">
                <pre className="overflow-x-auto rounded bg-[#0b0a09] p-4 font-mono text-xs leading-relaxed text-[#d7d2e2]">
                  {registryConfig}
                </pre>
                <p className="side-note">
                  Master manifest: <a href="/r/registry.json">/r/registry.json</a> · AI index:{' '}
                  <a href="/llms.txt">/llms.txt</a> · Search:{' '}
                  <a href="/search-index.json">/search-index.json</a>
                </p>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <span className="font-mono text-xs">4-Variant Naming</span>
              </div>
              <div className="panel-body">
                <div className="facts">
                  <div>
                    <span>TS-TW</span>
                    <b>TypeScript + Tailwind CSS</b>
                  </div>
                  <div>
                    <span>JS-TW</span>
                    <b>JavaScript + Tailwind CSS</b>
                  </div>
                  <div>
                    <span>TS-CSS</span>
                    <b>TypeScript + standalone CSS</b>
                  </div>
                  <div>
                    <span>JS-CSS</span>
                    <b>JavaScript + standalone CSS</b>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Categories</h2>
            <ol className="index-rows">
              {CATEGORIES.map((cat, idx) => {
                const count = getComponentsByCategory(cat.slug).length;
                return (
                  <li key={cat.slug}>
                    <Link href={`/docs/${cat.slug}`}>
                      <span className="ir-no">{String(idx + 1).padStart(2, '0')}</span>
                      <span className="ir-name">{cat.label}</span>
                      <span className="ir-blurb">{cat.blurb}</span>
                      <span className="ir-count">
                        {count} {count === 1 ? 'item' : 'items'}
                      </span>
                      <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M4 12L12 4M6 4h6v6" />
                      </svg>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
