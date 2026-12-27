'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, FileCode2, Sparkles, Terminal } from 'lucide-react';
import { codeHtml } from '@/app/lib/highlight';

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

interface ComponentCodePanelProps {
  folderName: string;
  displayName: string;
  variants: string[];
  promptMd: string;
}

const VARIANT_LABELS: Record<string, string> = {
  'TS-TW': 'TS + Tailwind',
  'JS-TW': 'JS + Tailwind',
  'TS-CSS': 'TS + CSS',
  'JS-CSS': 'JS + CSS',
};

export default function ComponentCodePanel({
  folderName,
  displayName,
  variants,
  promptMd,
}: ComponentCodePanelProps) {
  const available = variants.length ? variants : ['TS-TW'];
  const [tab, setTab] = useState<'code' | 'prompt'>('code');
  const [variant, setVariant] = useState(available[0]);
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [cache, setCache] = useState<Record<string, RegistryPayload>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  const installCmd = `npx shadcn@latest add @pixel-kit/${folderName}-${variant}`;
  const currentPayload = cache[variant];

  useEffect(() => {
    if (cache[variant]) return;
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
      <div className="panel">
        <div className="panel-head">
          <span className="inline-flex items-center gap-2 font-mono text-xs">
            <Terminal className="h-3.5 w-3.5 text-[#ff6a42]" />
            Install ({variant})
          </span>
          <button
            type="button"
            className={`copy inline-flex items-center gap-1.5 ${copied === 'install' ? 'ok' : ''}`}
            onClick={() => void copyText(installCmd, 'install')}
          >
            {copied === 'install' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied === 'install' ? 'Copied' : 'Copy'}
          </button>
        </div>
        <div className="panel-body">
          <div className="install-row">
            <code>{installCmd}</code>
          </div>
          <p className="side-note">
            Endpoint: <a href={`/r/${folderName}-${variant}.json`}>/r/{folderName}-{variant}.json</a>
          </p>
        </div>
      </div>

      <div className="code-card">
        <div className="code-top">
          <button
            type="button"
            className={`flavor inline-flex items-center gap-1.5 ${tab === 'code' ? 'is-active' : ''}`}
            onClick={() => setTab('code')}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            Source
          </button>
          {promptMd && (
            <button
              type="button"
              className={`flavor inline-flex items-center gap-1.5 ${tab === 'prompt' ? 'is-active' : ''}`}
              onClick={() => setTab('prompt')}
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Prompt
            </button>
          )}

          {tab === 'code' && (
            <div className="ml-auto flex flex-wrap items-center gap-1">
              {available.map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`flavor ${v === variant ? 'is-active' : ''}`}
                  aria-pressed={v === variant}
                  onClick={() => {
                    setVariant(v);
                    setActiveFileIdx(0);
                  }}
                >
                  {VARIANT_LABELS[v] || v}
                </button>
              ))}
            </div>
          )}
        </div>

        {tab === 'code' ? (
          <div>
            {files.length > 1 && (
              <div className="flex flex-wrap items-center gap-1 border-b border-[#f6f3ec]/10 px-3 py-2">
                {files.map((f, idx) => (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => setActiveFileIdx(idx)}
                    className={`rounded px-2.5 py-1 font-mono text-[11px] transition-colors ${
                      idx === activeFileIdx
                        ? 'bg-[#f6f3ec]/12 text-[#f6f3ec]'
                        : 'text-[#a6a198] hover:text-[#f6f3ec]'
                    }`}
                  >
                    {f.path.split('/').pop()}
                  </button>
                ))}
                {activeFile && (
                  <button
                    type="button"
                    className={`copy ml-auto inline-flex items-center gap-1.5 ${copied === 'source' ? 'ok' : ''}`}
                    onClick={() => void copyText(activeFile.content, 'source')}
                  >
                    {copied === 'source' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied === 'source' ? 'Copied' : 'Copy file'}
                  </button>
                )}
              </div>
            )}

            {files.length === 1 && activeFile && (
              <div className="flex items-center justify-between border-b border-[#f6f3ec]/10 px-4 py-2">
                <span className="font-mono text-[11px] text-[#a6a198]">{activeFile.path}</span>
                <button
                  type="button"
                  className={`copy inline-flex items-center gap-1.5 ${copied === 'source' ? 'ok' : ''}`}
                  onClick={() => void copyText(activeFile.content, 'source')}
                >
                  {copied === 'source' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copied === 'source' ? 'Copied' : 'Copy file'}
                </button>
              </div>
            )}

            {loading ? (
              <div className="p-6 font-mono text-xs text-[#a6a198]">Loading {displayName} ({variant})…</div>
            ) : error ? (
              <div className="p-6 font-mono text-xs text-red-300">{error}</div>
            ) : activeFile ? (
              <pre
                className="code max-h-[540px] overflow-auto"
                dangerouslySetInnerHTML={{ __html: codeHtml(activeFile.content) }}
              />
            ) : (
              <div className="p-6 font-mono text-xs text-[#a6a198]">No source files published for this variant.</div>
            )}
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between border-b border-[#f6f3ec]/10 px-4 py-2">
              <span className="font-mono text-[11px] text-[#a6a198]">prompt.md</span>
              <button
                type="button"
                className={`copy inline-flex items-center gap-1.5 ${copied === 'prompt' ? 'ok' : ''}`}
                onClick={() => void copyText(promptMd, 'prompt')}
              >
                {copied === 'prompt' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied === 'prompt' ? 'Copied' : 'Copy prompt'}
              </button>
            </div>
            <pre className="max-h-[540px] overflow-auto whitespace-pre-wrap p-5 font-mono text-xs leading-relaxed text-[#d7d2e2]">
              {promptMd}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
