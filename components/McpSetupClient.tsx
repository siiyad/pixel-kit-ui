'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink, Sparkles, Terminal } from 'lucide-react';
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
    note: 'Restart or reload MCP servers in Antigravity settings after saving. Agents will automatically discover @pixel-kit items from your project components.json.',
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
    note: 'Enable the server under Settings → Cursor Settings → MCP after adding this file to your project root.',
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
    filePath: '.mcp.json (or CLI)',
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
    note: 'VS Code Copilot Agent Mode picks up workspace MCP definitions automatically from .vscode/mcp.json.',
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
    note: 'Refresh MCP servers in Cascade settings after adding the pixel-kit entry.',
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

const EXAMPLE_PROMPTS = [
  'Search the @pixel-kit registry for WebGL2 shader backgrounds and add AuroraCaustics-TS-TW to my hero section.',
  'List all components in @pixel-kit and show me the dependencies required for AuroraCaustics-TS-CSS.',
  `Read ${LLMS_TXT_URL} and recommend which Pixel Kit component and template match a dark developer observability landing page.`,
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
    <div className="space-y-10">
      {/* Step 1: Agent Context Quick Copy */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="panel">
          <div className="panel-head">
            <span className="inline-flex items-center gap-2 font-mono text-xs">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
              Agent Context Index (/llms.txt)
            </span>
            <button
              type="button"
              className={`copy inline-flex items-center gap-1.5${copied === 'llms' ? ' ok' : ''}`}
              onClick={() => void copy(LLMS_TXT_URL, 'llms')}
            >
              {copied === 'llms' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied === 'llms' ? 'Copied' : 'Copy Agent Context URL'}
            </button>
          </div>
          <div className="panel-body">
            <div className="install-row">
              <code>{LLMS_TXT_URL}</code>
            </div>
            <p className="side-note">
              Compact machine-readable manifest listing every component, variant, template, and ZIP URL.{' '}
              <a href="/llms.txt" target="_blank" rel="noreferrer">
                Open /llms.txt <ExternalLink className="ml-0.5 inline h-3 w-3" />
              </a>
            </p>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <span className="inline-flex items-center gap-2 font-mono text-xs">
              <Terminal className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
              Public Registry JSON
            </span>
            <button
              type="button"
              className={`copy inline-flex items-center gap-1.5${copied === 'reg' ? ' ok' : ''}`}
              onClick={() => void copy(REGISTRY_JSON_URL, 'reg')}
            >
              {copied === 'reg' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied === 'reg' ? 'Copied' : 'Copy URL'}
            </button>
          </div>
          <div className="panel-body">
            <div className="install-row">
              <code>{REGISTRY_JSON_URL}</code>
            </div>
            <p className="side-note">
              CORS-enabled shadcn registry index served directly from static edge storage.{' '}
              <a href="/r/registry.json" target="_blank" rel="noreferrer">
                Open /r/registry.json <ExternalLink className="ml-0.5 inline h-3 w-3" />
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* Step 2: components.json */}
      <section className="space-y-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">1. Add @pixel-kit to components.json</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            This configures both the shadcn CLI and the shadcn MCP server to fetch verified Pixel Kit
            components directly from our public endpoint — no access to any private repository required.
          </p>
        </div>

        <div className="code-card" style={{ marginTop: 0 }}>
          <div className="code-top">
            <span className="flavor is-active font-mono">components.json</span>
            <button
              type="button"
              className={`copy ml-auto inline-flex items-center gap-1.5${copied === 'comp-json' ? ' ok' : ''}`}
              onClick={() => void copy(COMPONENTS_JSON, 'comp-json')}
            >
              {copied === 'comp-json' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied === 'comp-json' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="code" dangerouslySetInnerHTML={{ __html: codeHtml(COMPONENTS_JSON) }} />
        </div>
      </section>

      {/* Step 3: MCP Server Config by IDE */}
      <section className="space-y-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">2. Connect the shadcn MCP Server</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Pick your AI coding client below and paste the JSON block into its MCP configuration file.
          </p>
        </div>

        <div className="code-card" style={{ marginTop: 0 }}>
          <div className="code-top">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="AI client">
              {MCP_CLIENTS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={c.id === active.id}
                  className={`flavor${c.id === active.id ? ' is-active' : ''}`}
                  onClick={() => setClientId(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`copy ml-auto inline-flex items-center gap-1.5${copied === 'mcp-json' ? ' ok' : ''}`}
              onClick={() => void copy(active.snippet, 'mcp-json')}
            >
              {copied === 'mcp-json' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied === 'mcp-json' ? 'Copied' : 'Copy config'}
            </button>
          </div>

          <div className="code-file-tabs justify-between">
            <span className="font-mono text-[11px] text-[#9de5c1]">{active.filePath}</span>
          </div>

          <pre className="code" dangerouslySetInnerHTML={{ __html: codeHtml(active.snippet) }} />
        </div>

        <p className="side-note">{active.note}</p>

        <div className="cmd-box mt-3">
          <code>claude mcp add pixel-kit -- npx -y shadcn@latest mcp</code>
          <button
            type="button"
            className={`copy${copied === 'claude-cli' ? ' ok' : ''}`}
            onClick={() => void copy('claude mcp add pixel-kit -- npx -y shadcn@latest mcp', 'claude-cli')}
          >
            {copied === 'claude-cli' ? 'Copied' : 'Copy'}
          </button>
        </div>
      </section>

      {/* Step 4: Example Prompts */}
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold tracking-tight">3. Try these agent prompts</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {EXAMPLE_PROMPTS.map((prompt, idx) => (
            <div key={idx} className="panel flex flex-col justify-between p-4">
              <p className="text-sm leading-relaxed text-[var(--muted)]">“{prompt}”</p>
              <button
                type="button"
                className={`copy mt-4 w-fit inline-flex items-center gap-1.5${copied === `p-${idx}` ? ' ok' : ''}`}
                style={{ marginLeft: 0 }}
                onClick={() => void copy(prompt, `p-${idx}`)}
              >
                {copied === `p-${idx}` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied === `p-${idx}` ? 'Copied' : 'Copy prompt'}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
