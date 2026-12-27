'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, ExternalLink, FileText, Terminal } from 'lucide-react';
import { SITE_URL } from '@/src/generated/catalog';
import { codeHtml } from '@/app/lib/highlight';

type ClientId = 'antigravity' | 'cursor' | 'claude' | 'vscode' | 'windsurf';

interface ClientConfig {
  id: ClientId;
  label: string;
  filePath: string;
  note: string;
  snippet: string;
}

const REGISTRY_JSON_URL = `${SITE_URL}/r/registry.json`;
const LLMS_TXT_URL = `${SITE_URL}/llms.txt`;
const REGISTRY_PATTERN = `${SITE_URL}/r/{name}.json`;

const COMPONENTS_JSON = JSON.stringify(
  {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    registries: {
      '@pixel-kit': REGISTRY_PATTERN,
    },
  },
  null,
  2,
);

const MCP_CLIENTS: ClientConfig[] = [
  {
    id: 'antigravity',
    label: 'Antigravity',
    filePath: '~/.gemini/antigravity/mcp_config.json',
    note: 'Reload MCP servers in Antigravity settings after saving. Agents discover @pixel-kit components from your workspace components.json.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          'pixel-kit': {
            command: 'npx',
            args: ['-y', 'shadcn@latest', 'mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'cursor',
    label: 'Cursor',
    filePath: '.cursor/mcp.json',
    note: 'Enable the server in Settings → Cursor Settings → MCP after adding this file to your project root.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          'pixel-kit': {
            command: 'npx',
            args: ['-y', 'shadcn@latest', 'mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'claude',
    label: 'Claude Code',
    filePath: '.mcp.json',
    note: 'Or run: claude mcp add pixel-kit -- npx -y shadcn@latest mcp',
    snippet: JSON.stringify(
      {
        mcpServers: {
          'pixel-kit': {
            command: 'npx',
            args: ['-y', 'shadcn@latest', 'mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'vscode',
    label: 'VS Code',
    filePath: '.vscode/mcp.json',
    note: 'VS Code Agent Mode discovers workspace MCP entries directly from .vscode/mcp.json.',
    snippet: JSON.stringify(
      {
        servers: {
          'pixel-kit': {
            type: 'stdio',
            command: 'npx',
            args: ['-y', 'shadcn@latest', 'mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'windsurf',
    label: 'Windsurf',
    filePath: '~/.codeium/windsurf/mcp_config.json',
    note: 'Refresh MCP servers in Cascade settings after saving.',
    snippet: JSON.stringify(
      {
        mcpServers: {
          'pixel-kit': {
            command: 'npx',
            args: ['-y', 'shadcn@latest', 'mcp'],
          },
        },
      },
      null,
      2,
    ),
  },
];

const MCP_TOOL_SPECS = [
  {
    name: 'search_pixel_kit',
    args: '{ query: string, category?: "websites" | "shaders" | "motion" | "text" | "ui" | "micro" }',
    desc: 'Search verified Pixel-Kit components and responsive website templates by name, tag, or category.',
  },
  {
    name: 'install_component',
    args: '{ name: string, variant?: "TS-TW" | "JS-TW" | "TS-CSS" | "JS-CSS" }',
    desc: 'Fetch and write component source files plus dependency instructions directly into your repository.',
  },
  {
    name: 'get_website_blueprint',
    args: '{ slug: string, section?: string }',
    desc: 'Return the modular file tree, section code, and A-to-Z implementation prompt for a full website template.',
  },
];

export default function McpSetupClient() {
  const [clientId, setClientId] = useState<ClientId>('antigravity');
  const [copied, setCopied] = useState('');

  const active = MCP_CLIENTS.find((c) => c.id === clientId) ?? MCP_CLIENTS[0];

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Direct Manifest Copy Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="lg-panel p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              <FileText className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              /llms.txt
            </span>
            <button
              type="button"
              onClick={() => void copy(LLMS_TXT_URL, 'llms')}
              className="lg-btn lg-btn-pill px-3 py-1 text-[12px]"
            >
              {copied === 'llms' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === 'llms' ? 'Copied' : 'Copy URL'}
            </button>
          </div>
          <code
            className="mt-3 block truncate rounded-[12px] px-3 py-2 font-mono text-[11.5px]"
            style={{ background: 'var(--code-bg)', color: 'var(--code-ink)', border: '1px solid var(--divider)' }}
          >
            {LLMS_TXT_URL}
          </code>
          <p className="mt-2.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            Machine-readable index of every published component, variant, and template.{' '}
            <a href="/llms.txt" target="_blank" rel="noreferrer" className="underline underline-offset-2">
              Open <ExternalLink className="inline h-3 w-3" />
            </a>
          </p>
        </section>

        <section className="lg-panel p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              <Terminal className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              /r/registry.json
            </span>
            <button
              type="button"
              onClick={() => void copy(REGISTRY_JSON_URL, 'reg')}
              className="lg-btn lg-btn-pill px-3 py-1 text-[12px]"
            >
              {copied === 'reg' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === 'reg' ? 'Copied' : 'Copy URL'}
            </button>
          </div>
          <code
            className="mt-3 block truncate rounded-[12px] px-3 py-2 font-mono text-[11.5px]"
            style={{ background: 'var(--code-bg)', color: 'var(--code-ink)', border: '1px solid var(--divider)' }}
          >
            {REGISTRY_JSON_URL}
          </code>
          <p className="mt-2.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            CORS-enabled shadcn registry manifest served statically.{' '}
            <a href="/r/registry.json" target="_blank" rel="noreferrer" className="underline underline-offset-2">
              Open <ExternalLink className="inline h-3 w-3" />
            </a>
          </p>
        </section>
      </div>

      {/* Step 1: components.json */}
      <section className="lg-panel overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
          style={{ borderBottom: '1px solid var(--divider)' }}
        >
          <div>
            <h2 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              1. Register @pixel-kit in components.json
            </h2>
            <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
              Enables both the shadcn CLI and MCP server with public JSON endpoints.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copy(COMPONENTS_JSON, 'comp-json')}
            className="lg-btn lg-btn-pill px-3.5 py-1.5 text-[12px]"
          >
            {copied === 'comp-json' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied === 'comp-json' ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre className="lg-code" dangerouslySetInnerHTML={{ __html: codeHtml(COMPONENTS_JSON) }} />
      </section>

      {/* Step 2: IDE MCP JSON */}
      <section className="lg-panel overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
          style={{ borderBottom: '1px solid var(--divider)' }}
        >
          <div>
            <h2 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              2. Connect Your Coding Client
            </h2>
            <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
              {active.note}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copy(active.snippet, 'mcp-json')}
            className="lg-btn lg-btn-accent lg-btn-pill px-3.5 py-1.5 text-[12px]"
          >
            {copied === 'mcp-json' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied === 'mcp-json' ? 'Copied' : 'Copy config'}
          </button>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-3 px-6 py-3"
          style={{ borderBottom: '1px solid var(--divider)', background: 'var(--control-bg)' }}
        >
          <div role="tablist" aria-label="Coding client" className="flex flex-wrap gap-1">
            {MCP_CLIENTS.map((c) => {
              const selected = c.id === active.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setClientId(c.id)}
                  className="relative rounded-full px-3 py-1 text-[12px] font-medium transition-colors"
                  style={{
                    color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {selected && (
                    <motion.span
                      layoutId="mcp-client-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'var(--control-bg-active)' }}
                    />
                  )}
                  <span className="relative z-10">{c.label}</span>
                </button>
              );
            })}
          </div>
          <code className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {active.filePath}
          </code>
        </div>

        <pre className="lg-code" dangerouslySetInnerHTML={{ __html: codeHtml(active.snippet) }} />
      </section>

      {/* Step 3: Name-based MCP Tool Contract Spec */}
      <section className="lg-panel p-6">
        <h2 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
          3. Name-Based MCP Call Specification
        </h2>
        <p className="mt-1 text-[13px]" style={{ color: 'var(--text-secondary)' }}>
          Standardized tool signatures for resolving Pixel-Kit entries by human-readable name.
        </p>

        <div className="mt-4 space-y-3">
          {MCP_TOOL_SPECS.map((tool) => (
            <div
              key={tool.name}
              className="rounded-[16px] p-4"
              style={{
                background: 'var(--control-bg)',
                border: '1px solid var(--divider)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <code className="font-mono text-[13px] font-semibold" style={{ color: 'var(--accent)' }}>
                  {tool.name}
                </code>
                <button
                  type="button"
                  onClick={() => void copy(`${tool.name}(${tool.args})`, tool.name)}
                  className="text-[11px] font-medium hover:opacity-80"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {copied === tool.name ? 'Copied' : 'Copy signature'}
                </button>
              </div>
              <code className="mt-1.5 block font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {tool.args}
              </code>
              <p className="mt-2 text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
                {tool.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
