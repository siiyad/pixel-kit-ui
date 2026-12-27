import Link from 'next/link';
import { CATEGORIES, FACTORY_COMPONENTS, FACTORY_TEMPLATES } from '@/src/generated/catalog';

const FACTORY_REPO = 'https://github.com/siiyad/pixel-kit-factory';

export default function Footer() {
  return (
    <footer className="foot">
      <div className="container">
        <div className="foot-main">
          <div className="foot-brand">
            <Link className="brand" href="/">
              <svg className="mark" viewBox="0 0 22 22" aria-hidden="true">
                <rect className="px-a" x="0" y="0" width="10" height="10" rx="1.5" />
                <rect className="px-a" x="12" y="0" width="10" height="10" rx="1.5" />
                <rect className="px-a" x="0" y="12" width="10" height="10" rx="1.5" />
                <rect className="px-b" x="12" y="12" width="10" height="10" rx="1.5" />
              </svg>
              <span>Pixel Kit</span>
            </Link>
            <p>
              Verified React components and starter templates.
              <br />
              {FACTORY_COMPONENTS.length} {FACTORY_COMPONENTS.length === 1 ? 'component' : 'components'} ·{' '}
              {FACTORY_TEMPLATES.length} {FACTORY_TEMPLATES.length === 1 ? 'template' : 'templates'}.
            </p>
            <p className="foot-legal">
              Synced from{' '}
              <a href={FACTORY_REPO} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                siiyad/pixel-kit-factory
              </a>
            </p>
          </div>

          <nav className="foot-links" aria-label="Footer">
            <div>
              <h3>Explore</h3>
              <Link href="/components">Components</Link>
              <Link href="/templates">Templates</Link>
              <Link href="/docs">Docs</Link>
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
                Factory Source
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
