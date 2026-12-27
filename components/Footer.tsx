import Link from 'next/link';
import { CATEGORIES, FACTORY_COMPONENTS, FACTORY_TEMPLATES } from '@/src/generated/catalog';

const FACTORY_REPO = 'https://github.com/siiyad/pixel-kit-factory';

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h9M8.5 4l4 4-4 4" />
  </svg>
);

const GitHubMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.35 4.68-4.58 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"
    />
  </svg>
);

export default function Footer({ showCta = false }: { showCta?: boolean }) {
  return (
    <footer className="foot">
      <div className="container">
        {showCta && (
          <div className="foot-cta reveal">
            <h2>
              Start with
              <br />
              one part.
            </h2>
            <div className="foot-cta-side">
              <p>
                Pick a specimen, tune it live, copy the source, or connect your AI agent directly
                over MCP. No account, no paywall, no wrapper package.
              </p>
              <div className="lede-actions">
                <Link className="btn" href="/components">
                  Browse components <Arrow />
                </Link>
                <a className="link-u" href={FACTORY_REPO} target="_blank" rel="noreferrer">
                  <GitHubMark /> Factory <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </div>
        )}

        <div className="foot-main">
          <div className="foot-brand">
            <Link className="brand" href="/">
              <svg className="mark" viewBox="0 0 22 22" aria-hidden="true">
                <rect className="px-a" x="0" y="0" width="10" height="10" />
                <rect className="px-a" x="12" y="0" width="10" height="10" />
                <rect className="px-a" x="0" y="12" width="10" height="10" />
                <rect className="px-b" x="12" y="12" width="10" height="10" />
              </svg>
              <span>Pixel Kit</span>
            </Link>
            <p>
              Animated React components &amp; templates.
              <br />
              {FACTORY_COMPONENTS.length} {FACTORY_COMPONENTS.length === 1 ? 'component' : 'components'} ·{' '}
              {FACTORY_TEMPLATES.length} {FACTORY_TEMPLATES.length === 1 ? 'template' : 'templates'}.
            </p>
            <p className="foot-legal">
              © 2026 Pixel Kit
              <br />
              Registry:{' '}
              <a href={FACTORY_REPO} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                siiyad/pixel-kit-factory
              </a>
            </p>
          </div>

          <nav className="foot-links" aria-label="Footer">
            <div>
              <h3>Library</h3>
              <Link href="/components">Components</Link>
              <Link href="/templates">Templates</Link>
              <Link href="/docs">Docs</Link>
              <Link href="/docs/mcp">MCP Setup</Link>
            </div>
            <div>
              <h3>Categories</h3>
              {CATEGORIES.map((c) => (
                <Link key={c.slug} href={`/docs/${c.slug}`}>
                  {c.label}
                </Link>
              ))}
            </div>
            <div>
              <h3>Registry</h3>
              <a href="/r/registry.json">registry.json</a>
              <a href="/llms.txt">llms.txt</a>
              <a href="/search-index.json">search-index.json</a>
              <a href={FACTORY_REPO} target="_blank" rel="noreferrer">
                Factory Source ↗
              </a>
            </div>
          </nav>
        </div>

        <div className="foot-word" aria-hidden="true">
          Pixel Kit
        </div>
      </div>
    </footer>
  );
}
