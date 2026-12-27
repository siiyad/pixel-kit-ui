import Link from 'next/link';
import Footer from '@/components/Footer';
import McpSetupClient from '@/components/McpSetupClient';
import { FACTORY_COMPONENTS, FACTORY_TEMPLATES, SITE_URL } from '@/src/generated/catalog';

export const metadata = {
  title: 'MCP & AI Agent Setup',
  description:
    'Connect Antigravity, Cursor, Claude Code, VS Code, or Windsurf directly to the public Pixel Kit shadcn registry over MCP.',
  alternates: { canonical: `${SITE_URL}/docs/mcp` },
};

export default function McpDocsPage() {
  return (
    <>
      <main className="browse">
        <div className="container space-y-10">
          <div className="crumb">
            <Link href="/docs">Docs</Link>
            <span>/</span>
            <span>MCP &amp; AI Agents</span>
          </div>

          <header className="browse-head">
            <div className="browse-head-main">
              <p className="eyebrow">Open registry protocol</p>
              <h1>MCP &amp; AI Agent Setup</h1>
              <p className="section-sub">
                Let external coding agents search, inspect, and install verified Pixel Kit
                components via the standard <code>shadcn</code> MCP server — pulling straight from
                public JSON endpoints with zero private repository access.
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
                <dt>Transport</dt>
                <dd>stdio</dd>
              </div>
            </dl>
          </header>

          <McpSetupClient />
        </div>
      </main>
      <Footer />
    </>
  );
}
