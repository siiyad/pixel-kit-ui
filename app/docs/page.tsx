import Link from 'next/link';
import { ArrowRight, Keyboard, Terminal, Layers } from 'lucide-react';
import {
  CATEGORIES,
  FACTORY_COMPONENTS,
  FACTORY_TEMPLATES,
  SITE_URL,
  getComponentsByCategory,
} from '@/src/generated/catalog';
import { codeHtml } from '@/app/lib/highlight';

export const metadata = {
  title: 'Documentation',
  description: 'Quick start, Vibe Coder workflow, CLI and giget reference, and keyboard shortcuts for Pixel-Kit.',
};

const SHORTCUTS = [
  { keys: '⌘K / Ctrl+K', action: 'Open Spotlight search across components, websites, and docs' },
  { keys: 'I', action: 'Collapse or expand the floating Stage Inspector' },
  { keys: '← / →', action: 'Cycle featured stage items or move focus between Library cards' },
  { keys: 'Space', action: 'Open Quick Look preview overlay in Library' },
  { keys: 'Enter', action: 'Open the full Workbench for the focused item' },
  { keys: 'Esc', action: 'Close Spotlight, Quick Look, or active overlays' },
];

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
    <main className="mx-auto min-h-dvh w-full max-w-[1040px] px-4 pt-24 pb-24 sm:px-6 md:pt-28">
      <div className="space-y-8">
        {/* Header */}
        <header className="lg-panel p-6 sm:p-8">
          <h1
            className="text-3xl font-semibold tracking-[-0.025em] sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Documentation
          </h1>
          <p className="mt-2.5 max-w-2xl text-[14.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Everything you need to preview, customize, copy, or install Pixel-Kit components and
            responsive website templates — whether you prefer visual prompts in Vibe mode or CLI
            tooling in Dev mode.
          </p>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href="/library" className="lg-btn lg-btn-accent lg-btn-pill">
              Open Library
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/docs/mcp" className="lg-btn lg-btn-pill">
              MCP Connect
            </Link>
            <a href="/r/registry.json" className="lg-btn lg-btn-pill font-mono text-[12px]">
              /r/registry.json
            </a>
          </div>
        </header>

        {/* Vibe Coder & Dev CLI Cards */}
        <div className="grid gap-5 md:grid-cols-2">
          <section className="lg-panel p-6">
            <div className="flex items-center gap-2 text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              <Layers className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <h2>Vibe Mode Workflow</h2>
            </div>
            <ol className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              <li>1. Switch the top-right pill to <strong style={{ color: 'var(--text-primary)' }}>Vibe</strong>.</li>
              <li>2. Adjust accent color, corner radius, or shader sliders live inside the Inspector.</li>
              <li>3. Click <strong style={{ color: 'var(--text-primary)' }}>Copy AI Prompt</strong> to grab the full A-to-Z specification ready for Antigravity, Cursor, Claude Code, DeepSeek, or local models.</li>
              <li>4. Use <strong style={{ color: 'var(--text-primary)' }}>Download ZIP</strong> to assemble a standalone starter directly in your browser, or <strong style={{ color: 'var(--text-primary)' }}>Open Sandbox</strong> to edit live in StackBlitz.</li>
            </ol>
          </section>

          <section className="lg-panel p-6">
            <div className="flex items-center gap-2 text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              <Terminal className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <h2>CLI &amp; giget Reference</h2>
            </div>
            <div className="mt-4 space-y-3 font-mono text-[11.5px]">
              <div>
                <p className="mb-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Install any component (shadcn CLI)
                </p>
                <pre
                  className="overflow-x-auto rounded-[12px] p-3"
                  style={{ background: 'var(--code-bg)', color: 'var(--code-ink)', border: '1px solid var(--divider)' }}
                >
                  npx shadcn@latest add {SITE_URL}/r/AuroraCaustics-TS-TW.json
                </pre>
              </div>
              <div>
                <p className="mb-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Pull a complete website template (giget)
                </p>
                <pre
                  className="overflow-x-auto rounded-[12px] p-3"
                  style={{ background: 'var(--code-bg)', color: 'var(--code-ink)', border: '1px solid var(--divider)' }}
                >
                  npx giget@latest gh:siiyad/pixel-kit-factory/registry/templates/kestrel-telemetry my-app
                </pre>
              </div>
            </div>
          </section>
        </div>

        {/* components.json */}
        <section className="lg-panel overflow-hidden">
          <div
            className="flex items-center justify-between px-6 py-4"
            style={{ borderBottom: '1px solid var(--divider)' }}
          >
            <h2 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Registry Configuration (components.json)
            </h2>
            <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {FACTORY_COMPONENTS.length} components · {FACTORY_TEMPLATES.length} websites
            </span>
          </div>
          <pre
            className="lg-code"
            dangerouslySetInnerHTML={{ __html: codeHtml(registryConfig) }}
          />
        </section>

        {/* Keyboard Shortcuts */}
        <section className="lg-panel p-6">
          <div className="flex items-center gap-2 text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            <Keyboard className="h-4 w-4" style={{ color: 'var(--accent)' }} />
            <h2>Keyboard Shortcuts</h2>
          </div>
          <dl className="mt-4 divide-y" style={{ borderColor: 'var(--divider)' }}>
            {SHORTCUTS.map((s) => (
              <div
                key={s.keys}
                className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center"
                style={{ borderColor: 'var(--divider)' }}
              >
                <dt className="text-[13.5px]" style={{ color: 'var(--text-secondary)' }}>
                  {s.action}
                </dt>
                <dd>
                  <kbd
                    className="inline-block rounded-[8px] px-2.5 py-1 font-mono text-[11px] font-medium"
                    style={{
                      background: 'var(--control-bg)',
                      border: '1px solid var(--rim)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {s.keys}
                  </kbd>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Categories */}
        <section className="lg-panel p-6">
          <h2 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Categories
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((cat) => {
              const count = getComponentsByCategory(cat.slug).length;
              return (
                <Link
                  key={cat.slug}
                  href={`/docs/${cat.slug}`}
                  className="flex items-center justify-between gap-3 rounded-[16px] p-4 transition-colors"
                  style={{
                    background: 'var(--control-bg)',
                    border: '1px solid var(--divider)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                      {cat.label}
                    </div>
                    <div className="mt-0.5 truncate text-[12px]" style={{ color: 'var(--text-muted)' }}>
                      {cat.blurb}
                    </div>
                  </div>
                  <span
                    className="tnum shrink-0 font-mono text-[11px]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {count}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
