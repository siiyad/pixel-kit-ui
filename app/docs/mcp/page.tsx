import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import McpSetupClient from '@/components/McpSetupClient';
import { SITE_URL } from '@/src/generated/catalog';

export const metadata = {
  title: 'MCP Connect',
  description:
    'Connect Antigravity, Cursor, Claude Code, VS Code, or Windsurf to the public Pixel-Kit registry over MCP.',
  alternates: { canonical: `${SITE_URL}/docs/mcp` },
};

export default function McpDocsPage() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[1040px] px-4 pt-24 pb-24 sm:px-6 md:pt-28">
      <Link
        href="/docs"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium transition-opacity hover:opacity-80"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Docs
      </Link>

      <header className="mt-4 mb-8">
        <h1
          className="text-3xl font-semibold tracking-[-0.025em] sm:text-4xl"
          style={{ color: 'var(--text-primary)' }}
        >
          MCP Connect
        </h1>
        <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Wire Antigravity, Cursor, Claude Code, VS Code, or Windsurf directly to Pixel-Kit&apos;s
          public JSON registry using the standard shadcn MCP server.
        </p>
      </header>

      <McpSetupClient />
    </main>
  );
}
