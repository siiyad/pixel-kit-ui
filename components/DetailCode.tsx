'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, Download, FileCode2, Sparkles, Terminal } from 'lucide-react';
import { codeHtml } from '@/app/lib/highlight';
import { SITE_URL } from '@/src/generated/catalog';

interface RegistryFile {
  path: string;
  target?: string;
  type: string;
  content: string;
}

interface RegistryPayload {
  name: string;
  files: RegistryFile[];
  dependencies?: string[];
}

export interface DetailCodeProps {
  folderName: string;
  displayName: string;
  factoryCategory: string;
  variants: string[];
  promptMd: string;
  dependencies?: string[];
}

const VARIANT_LABELS: Record<string, string> = {
  'TS-TW': 'TS-TW',
  'JS-TW': 'JS-TW',
  'TS-CSS': 'TS-CSS',
  'JS-CSS': 'JS-CSS',
};

type PkgManager = 'npm' | 'pnpm' | 'bun' | 'yarn';
const PKG_MANAGERS: PkgManager[] = ['npm', 'pnpm', 'bun', 'yarn'];

function runnerPrefix(pm: PkgManager): string {
  if (pm === 'pnpm') return 'pnpm dlx';
  if (pm === 'bun') return 'bunx --bun';
  if (pm === 'yarn') return 'yarn dlx';
  return 'npx';
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function DetailCode({
  folderName,
  displayName,
  factoryCategory,
  variants,
  promptMd,
  dependencies = [],
}: DetailCodeProps) {
  const available = variants.length ? variants : ['TS-TW'];
  const [sectionTab, setSectionTab] = useState<'code' | 'cli' | 'prompt'>('code');
  const [variant, setVariant] = useState(available[0]);
  const [pm, setPm] = useState<PkgManager>('npm');
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [cache, setCache] = useState<Record<string, RegistryPayload>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  const currentPayload = cache[variant];
  const registryUrl = `${SITE_URL}/r/${folderName}-${variant}.json`;
  const exec = runnerPrefix(pm);
  const shadcnCmd = `${exec} shadcn@latest add ${registryUrl}`;
  const jsrepoCmd = `${exec} jsrepo add ${registryUrl}`;

  const defaultExt = variant.startsWith('TS') ? 'tsx' : 'jsx';
  const rawBase = `https://raw.githubusercontent.com/siiyad/pixel-kit-factory/main/registry/components/${factoryCategory}/${folderName}/${variant}`;
  const rawCodeUrl = `${rawBase}/${folderName}.${defaultExt}`;
  const rawCssUrl = variant.endsWith('CSS') ? `${rawBase}/${folderName}.css` : null;
  const curlCmd = rawCssUrl
    ? `curl -fsSLO ${rawCodeUrl} && curl -fsSLO ${rawCssUrl}`
    : `curl -fsSLO ${rawCodeUrl}`;
  const depsCmd = dependencies.length
    ? pm === 'npm'
      ? `npm install ${dependencies.join(' ')}`
      : `${pm} add ${dependencies.join(' ')}`
    : '';

  useEffect(() => {
    if (cache[variant]) {
      setActiveFileIdx(0);
      return;
    }
    let alive = true;
    setLoading(true);
    setError('');
    fetch(`/r/${folderName}-${variant}.json`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as RegistryPayload;
      })
      .then((data) => {
        if (!alive) return;
        setCache((prev) => ({ ...prev, [variant]: data }));
        setActiveFileIdx(0);
      })
      .catch(() => {
        if (!alive) return;
        setError(`Could not load /r/${folderName}-${variant}.json`);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [cache, folderName, variant]);

  const files = currentPayload?.files ?? [];
  const activeFile = files[activeFileIdx] ?? files[0];
  const activeFilename = activeFile?.path.split('/').pop() || `${folderName}.${defaultExt}`;

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="space-y-4">
      {/* Quick CLI Install Panel */}
      <div className="panel install-panel">
        <div className="panel-head flex-wrap">
          <span className="inline-flex items-center gap-2 font-mono text-xs">
            <Terminal className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
            Quick Install · {variant}
          </span>
          <div className="flex items-center gap-2">
            <div className="pkg-tabs" role="tablist" aria-label="Package manager">
              {PKG_MANAGERS.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={pm === m}
                  className={`pkg-tab${pm === m ? ' is-active' : ''}`}
                  onClick={() => setPm(m)}
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`copy inline-flex items-center gap-1.5${copied === 'install' ? ' ok' : ''}`}
              onClick={() => void copyText(shadcnCmd, 'install')}
            >
              {copied === 'install' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied === 'install' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
        <div className="panel-body">
          <div className="install-row">
            <code>{shadcnCmd}</code>
          </div>
          <p className="side-note">
            JSON endpoint: <a href={`/r/${folderName}-${variant}.json`}>/r/{folderName}-{variant}.json</a>
            {' · '}
            Raw folder:{' '}
            <a
              href={`https://github.com/siiyad/pixel-kit-factory/tree/main/registry/components/${factoryCategory}/${folderName}/${variant}`}
              target="_blank"
              rel="noreferrer"
            >
              siiyad/pixel-kit-factory ↗
            </a>
          </p>
        </div>
      </div>

      {/* Main Code / CLI / AI Prompt Card */}
      <div className="code-card">
        <div className="code-top">
          <button
            type="button"
            className={`flavor inline-flex items-center gap-1.5${sectionTab === 'code' ? ' is-active' : ''}`}
            aria-pressed={sectionTab === 'code'}
            onClick={() => setSectionTab('code')}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            Code
          </button>
          <button
            type="button"
            className={`flavor inline-flex items-center gap-1.5${sectionTab === 'cli' ? ' is-active' : ''}`}
            aria-pressed={sectionTab === 'cli'}
            onClick={() => setSectionTab('cli')}
          >
            <Terminal className="h-3.5 w-3.5" />
            Shell / CLI
          </button>
          <button
            type="button"
            className={`flavor inline-flex items-center gap-1.5${sectionTab === 'prompt' ? ' is-active' : ''}`}
            aria-pressed={sectionTab === 'prompt'}
            onClick={() => setSectionTab('prompt')}
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Prompt
          </button>

          <span className="mx-1 hidden h-4 w-px bg-[var(--line-2)] sm:inline-block" aria-hidden="true" />

          {available.map((v) => (
            <button
              key={v}
              type="button"
              className={`flavor${v === variant ? ' is-active' : ''}`}
              aria-pressed={v === variant}
              onClick={() => {
                setVariant(v);
                if (sectionTab === 'prompt') setSectionTab('code');
              }}
            >
              {VARIANT_LABELS[v] || v}
            </button>
          ))}

          {sectionTab === 'code' && activeFile && (
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                className="detail-dl-btn"
                onClick={() => downloadTextFile(activeFilename, activeFile.content)}
                aria-label={`Download ${activeFilename}`}
              >
                <Download className="h-3 w-3" />
                {activeFilename}
              </button>
              <button
                type="button"
                className={`copy inline-flex items-center gap-1.5${copied === 'code' ? ' ok' : ''}`}
                onClick={() => void copyText(activeFile.content, 'code')}
              >
                {copied === 'code' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied === 'code' ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}

          {sectionTab === 'prompt' && (
            <button
              type="button"
              className={`copy ml-auto inline-flex items-center gap-1.5${copied === 'prompt' ? ' ok' : ''}`}
              onClick={() => void copyText(promptMd || `${displayName}`, 'prompt')}
            >
              {copied === 'prompt' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied === 'prompt' ? 'Copied' : 'Copy prompt'}
            </button>
          )}
        </div>

        {sectionTab === 'code' && (
          <>
            {files.length > 1 && (
              <div className="code-file-tabs" role="tablist" aria-label="Component files">
                {files.map((f, idx) => {
                  const base = f.path.split('/').pop() || f.path;
                  return (
                    <button
                      key={f.path}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeFileIdx}
                      className={`code-file-tab${idx === activeFileIdx ? ' is-active' : ''}`}
                      onClick={() => setActiveFileIdx(idx)}
                    >
                      {base}
                    </button>
                  );
                })}
              </div>
            )}

            {loading && !activeFile ? (
              <div className="p-6 font-mono text-xs text-[var(--muted-2)]">Loading {variant} source…</div>
            ) : error ? (
              <div className="p-6 font-mono text-xs text-[#ff6a42]">{error}</div>
            ) : activeFile ? (
              <pre className="code" dangerouslySetInnerHTML={{ __html: codeHtml(activeFile.content) }} />
            ) : (
              <div className="p-6 font-mono text-xs text-[var(--muted-2)]">No source file found for {variant}.</div>
            )}
          </>
        )}

        {sectionTab === 'cli' && (
          <div className="space-y-4 bg-[#0b0a09] p-5 text-[#f6f3ec]">
            <div>
              <div className="cmd-label">
                <span>shadcn CLI ({pm})</span>
                <button
                  type="button"
                  className={`copy${copied === 'cli-shadcn' ? ' ok' : ''}`}
                  onClick={() => void copyText(shadcnCmd, 'cli-shadcn')}
                >
                  {copied === 'cli-shadcn' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="cmd-box">
                <code>{shadcnCmd}</code>
              </div>
            </div>

            <div>
              <div className="cmd-label">
                <span>jsrepo CLI ({pm})</span>
                <button
                  type="button"
                  className={`copy${copied === 'cli-jsrepo' ? ' ok' : ''}`}
                  onClick={() => void copyText(jsrepoCmd, 'cli-jsrepo')}
                >
                  {copied === 'cli-jsrepo' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="cmd-box">
                <code>{jsrepoCmd}</code>
              </div>
            </div>

            <div>
              <div className="cmd-label">
                <span>Direct curl (raw factory repo)</span>
                <button
                  type="button"
                  className={`copy${copied === 'cli-curl' ? ' ok' : ''}`}
                  onClick={() => void copyText(curlCmd, 'cli-curl')}
                >
                  {copied === 'cli-curl' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="cmd-box">
                <code>{curlCmd}</code>
              </div>
            </div>

            {depsCmd && (
              <div>
                <div className="cmd-label">
                  <span>Peer dependencies</span>
                  <button
                    type="button"
                    className={`copy${copied === 'cli-deps' ? ' ok' : ''}`}
                    onClick={() => void copyText(depsCmd, 'cli-deps')}
                  >
                    {copied === 'cli-deps' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="cmd-box">
                  <code>{depsCmd}</code>
                </div>
              </div>
            )}
          </div>
        )}

        {sectionTab === 'prompt' && (
          <pre className="code whitespace-pre-wrap break-words font-mono text-xs leading-relaxed">
            {promptMd || `Build ${displayName} in React 19 + TypeScript with full accessibility and reduced-motion support.`}
          </pre>
        )}
      </div>
    </div>
  );
}
