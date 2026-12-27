import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import LandingFx from '@/components/LandingFx';
import LandingStage, { HeroBackdrop, type StagePick } from '@/components/LandingStage';
import Footer from '@/components/Footer';
import ART from '@/components/art';
import {
  CATEGORIES,
  FACTORY_COMPONENTS,
  FACTORY_TEMPLATES,
  SITE_URL,
  getComponentsByCategory,
  type CategorySlug,
} from '@/src/generated/catalog';

const FACTORY_REPO = 'https://github.com/siiyad/pixel-kit-factory';

const Arrow = ({ className = 'arrow' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h9M8.5 4l4 4-4 4" />
  </svg>
);

const CornerArrow = () => (
  <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 12L12 4M6 4h6v6" />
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

const Head = ({ title, note, action }: { title: ReactNode; note?: ReactNode; action?: ReactNode }) => (
  <div className="head reveal">
    <div className="head-row">
      <h2>{title}</h2>
      {action ? <span className="head-action">{action}</span> : null}
    </div>
    {note ? <p className="head-note">{note}</p> : null}
  </div>
);

const FAQS = [
  [
    'How does Pixel Kit stay verified?',
    'Every component and template is synced directly from siiyad/pixel-kit-factory after static checks, Playwright runtime capture, and visual verification. Nothing unverified enters the public registry.',
  ],
  [
    'What are the four flavours?',
    'Every component ships in TypeScript or JavaScript, styled with Tailwind CSS or standalone CSS stylesheets: TS-TW, JS-TW, TS-CSS, and JS-CSS. Pick yours on any component page to copy or download directly.',
  ],
  [
    'Can I connect my AI agent via MCP?',
    'Yes. Visit /docs/mcp to copy the ready-made components.json and shadcn MCP server config for Antigravity, Cursor, Claude Code, VS Code, or Windsurf — zero access to private repositories needed.',
  ],
  [
    'Can I install without adding a runtime wrapper package?',
    'Yes. Use shadcn CLI, jsrepo CLI, or direct curl from raw.githubusercontent.com/siiyad/pixel-kit-factory. The source code lands directly inside your own repository under the MIT license.',
  ],
  [
    'Why do some categories show zero items right now?',
    'Pixel Kit strictly publishes verified factory releases rather than dummy placeholder cards. As new Draft PRs are approved and merged in pixel-kit-factory, those shelves populate automatically on the next deploy.',
  ],
];

export default function Home() {
  const totalComponents = FACTORY_COMPONENTS.length;
  const totalTemplates = FACTORY_TEMPLATES.length;
  const heroShader =
    FACTORY_COMPONENTS.find((c) => c.slug === 'aurora-caustics')?.slug ??
    FACTORY_COMPONENTS.find((c) => c.category === 'backgrounds')?.slug;

  const primaryComponent = FACTORY_COMPONENTS[0];
  const installCmd = primaryComponent
    ? `npx shadcn@latest add ${SITE_URL}/r/${primaryComponent.folderName}-TS-TW.json`
    : `npx shadcn@latest add ${SITE_URL}/r/registry.json`;

  const stagePicks: StagePick[] = [
    ...FACTORY_COMPONENTS.slice(0, 3).map((c) => ({
      id: `comp-${c.slug}`,
      slug: c.slug,
      name: c.displayName,
      category: c.categoryLabel,
      categorySlug: c.category,
      href: c.href,
      tech: c.dependencies.length ? `${c.dependencies[0]} · live` : 'React 19 · live',
      kind: 'component' as const,
      bleed: c.category === 'backgrounds',
    })),
    ...FACTORY_TEMPLATES.slice(0, 1).map((t) => ({
      id: `tpl-${t.slug}`,
      slug: t.slug,
      name: t.displayName,
      category: 'Template',
      href: t.href,
      tech: `${t.sectionNames.length} sections`,
      kind: 'template' as const,
      previewSrc: t.previews[0],
    })),
    {
      id: 'canvas-contours',
      slug: 'topo-contours',
      name: 'Topo Contours',
      category: 'Canvas Stage',
      href: '/components',
      tech: '60fps fallback',
      kind: 'canvas',
      bleed: true,
    },
  ];

  const shelfItems = FACTORY_COMPONENTS.slice(0, 8);

  return (
    <main className="home">
      {/* ============ HERO ============ */}
      <section className="hero">
        <HeroBackdrop shaderSlug={heroShader} />
        <div className="container">
          <div className="mast">
            <span className="mast-brand">Verified specimen archive</span>
            <span className="mast-mid">React 19 · Next 16 · WebGL2</span>
            <span>
              {totalComponents} {totalComponents === 1 ? 'part' : 'parts'} · {totalTemplates}{' '}
              {totalTemplates === 1 ? 'template' : 'templates'} · MIT
            </span>
          </div>

          <div className="hero-grid">
            <div className="hero-copy">
              <h1 className="display">
                Animated parts
                <br />
                for the <em>web.</em>
              </h1>
              <p className="hero-sub">
                Verified React components, WebGL2 shaders, and full-page starter templates synced
                from pixel-kit-factory. Tune every live prop in the browser, copy 4-variant source,
                or wire your IDE over MCP.
              </p>
              <div className="lede-actions">
                <Link className="btn" href="/components">
                  Browse components <Arrow />
                </Link>
                <Link className="link-u" href="/docs/mcp">
                  MCP Setup <span aria-hidden="true">↗</span>
                </Link>
                <a className="link-u" href={FACTORY_REPO} target="_blank" rel="noreferrer">
                  <GitHubMark /> Factory <span aria-hidden="true">↗</span>
                </a>
              </div>
              <p className="install-line">
                <span className="install-label">Install</span>
                <code className="term-cmd" data-cmd={installCmd} />
                <button
                  className="copy-mini"
                  type="button"
                  data-copy={installCmd}
                  aria-label="Copy install command"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="9" y="9" width="11" height="11" rx="2" />
                    <path d="M5 15V6a1 1 0 0 1 1-1h9" />
                  </svg>
                </button>
              </p>
            </div>

            <LandingStage picks={stagePicks} />
          </div>
        </div>
      </section>

      {/* ============ CATEGORY INDEX ============ */}
      <section className="section">
        <div className="container">
          <Head
            title="Five shelves, one registry."
            note="Backgrounds, kinetic text, motion wrappers, interface primitives and micro interactions. Empty shelves stay honest until verified factory PRs merge."
            action={
              <Link className="link-u" href="/components">
                All {totalComponents} {totalComponents === 1 ? 'component' : 'components'} <Arrow />
              </Link>
            }
          />

          <ol className="index-rows reveal">
            {CATEGORIES.map((cat, i) => {
              const count = getComponentsByCategory(cat.slug).length;
              return (
                <li key={cat.slug}>
                  <Link href={`/docs/${cat.slug}`}>
                    <span className="ir-no">{String(i + 1).padStart(2, '0')}</span>
                    <span className="ir-name">{cat.label}</span>
                    <span className="ir-blurb">{cat.blurb}</span>
                    <span className={`ir-count${count === 0 ? ' ir-count-zero' : ''}`}>
                      {count} {count === 1 ? 'part' : 'parts'}
                    </span>
                    <CornerArrow />
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ============ LIVE SHELF ============ */}
      <section className="section">
        <div className="container">
          <Head
            title="Verified off the shelf."
            note="Every plate below comes straight from the synced factory registry with 4-variant source, Playwright previews, and AI blueprints."
            action={
              <Link className="link-u" href="/components">
                Browse components <Arrow />
              </Link>
            }
          />

          <div className="c-grid shelf-grid">
            {shelfItems.map((c) => (
              <article
                className="c-card reveal"
                key={`${c.category}/${c.slug}`}
                style={{ '--h': (c.displayName.length * 37) % 360 } as CSSProperties}
              >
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
                <Link
                  className="c-hit"
                  href={c.href}
                  aria-label={`${c.displayName} — ${c.categoryLabel}`}
                />
                <div className="c-foot" aria-hidden="true">
                  <b>{c.displayName}</b>
                  <span className="c-cat">{c.categoryLabel}</span>
                  <CornerArrow />
                </div>
              </article>
            ))}

            {FACTORY_TEMPLATES.map((t) => (
              <article
                className="c-card reveal"
                key={`tpl/${t.slug}`}
                style={{ '--h': 195 } as CSSProperties}
              >
                <div className="c-tile">
                  {t.previews[0] ? (
                    <img
                      src={t.previews[0]}
                      alt={`${t.displayName} desktop preview`}
                      className="h-full w-full object-cover object-top"
                      loading="lazy"
                    />
                  ) : (
                    <span className="font-mono text-xs text-[#a6a198]">{t.displayName}</span>
                  )}
                </div>
                <Link
                  className="c-hit"
                  href={t.href}
                  aria-label={`${t.displayName} — Template`}
                />
                <div className="c-foot" aria-hidden="true">
                  <b>{t.displayName}</b>
                  <span className="c-cat">Template · ZIP</span>
                  <CornerArrow />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ============ INSTALL & MCP ============ */}
      <section className="section">
        <div className="container">
          <div className="split">
            <div className="split-copy">
              <Head
                title="One command, and the file is yours."
                note="Pull directly from the public Pixel Kit JSON registry with shadcn, jsrepo, curl, or your AI coding agent via MCP. No wrapper package and no private repo credentials required."
              />
              <dl className="facts-list">
                <div>
                  <dt>Components</dt>
                  <dd>{totalComponents} verified</dd>
                </div>
                <div>
                  <dt>Templates</dt>
                  <dd>{totalTemplates} starter ZIP</dd>
                </div>
                <div>
                  <dt>Flavours</dt>
                  <dd>TS-TW · JS-TW · TS-CSS · JS-CSS</dd>
                </div>
                <div>
                  <dt>CLI / Agents</dt>
                  <dd>shadcn · jsrepo · MCP</dd>
                </div>
                <div>
                  <dt>Licence</dt>
                  <dd>MIT</dd>
                </div>
              </dl>
              <div className="mt-6 flex flex-wrap items-center gap-5">
                <Link className="link-u" href="/docs/mcp">
                  Connect MCP Server <span aria-hidden="true">↗</span>
                </Link>
                <a className="link-u" href="/llms.txt">
                  llms.txt <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>

            <div className="term reveal">
              <div className="term-bar">
                <span>Terminal · shadcn CLI</span>
                <button
                  className="copy-mini"
                  type="button"
                  data-copy={installCmd}
                  aria-label="Copy install command"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <rect x="9" y="9" width="11" height="11" rx="2" />
                    <path d="M5 15V6a1 1 0 0 1 1-1h9" />
                  </svg>
                </button>
              </div>
              <pre className="term-body">
                <span className="t-p">$</span> {installCmd}
                {'\n'}
                <span className="t-ok">ok</span> Checking registry @pixel-kit{'\n'}
                <span className="t-ok">ok</span> Created 1 file{'\n'}
                {primaryComponent
                  ? `     components/${primaryComponent.folderName}/${primaryComponent.folderName}.tsx`
                  : '     components/'}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* ============ FACTORY & OPEN REGISTRY STRIP ============ */}
      <section className="upstream">
        <div className="container up-in">
          <p>
            <b>Synced from pixel-kit-factory.</b> Public MIT component registry with CORS-enabled{' '}
            <a href="/r/registry.json">/r/registry.json</a>, machine-readable{' '}
            <a href="/llms.txt">/llms.txt</a>, and ready-to-paste configs for{' '}
            <Link href="/docs/mcp">Antigravity, Cursor, Claude Code &amp; VS Code</Link>.
          </p>
          <a className="link-u" href={FACTORY_REPO} target="_blank" rel="noreferrer">
            Factory Repo <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section className="section">
        <div className="container">
          <div className="faq-split">
            <Head
              title="Questions, answered."
              note="How the verified factory registry works, the four code flavours, CLI installation, and external MCP connections."
            />
            <div className="faq reveal">
              {FAQS.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Footer showCta />
      <LandingFx />
    </main>
  );
}
