'use client';

import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, FolderGit2, Monitor, Smartphone, Sparkles, Tablet } from 'lucide-react';
import type { FactoryTemplate } from '@/src/generated/catalog';
import { formatBytes } from '@/src/generated/catalog';
import { codeHtml } from '@/app/lib/highlight';

export default function TemplateDetailClient({ template }: { template: FactoryTemplate }) {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const factoryFolderUrl = `https://github.com/siiyad/pixel-kit-factory/tree/main/registry/templates/${template.folderName}`;
  const [selectedSectionId, setSelectedSectionId] = useState(template.sections[0]?.id ?? '');
  const [tab, setTab] = useState<'code' | 'prompt'>('code');
  const [copied, setCopied] = useState('');

  const section = template.sections.find((s) => s.id === selectedSectionId) ?? template.sections[0];

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-lg border border-[var(--line-2)] bg-[#0b0a09]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--panel)] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-xs transition-colors ${
                viewport === 'desktop'
                  ? 'bg-[var(--white-btn)] text-[var(--white-btn-ink)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-xs transition-colors ${
                viewport === 'tablet'
                  ? 'bg-[var(--white-btn)] text-[var(--white-btn-ink)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Tablet className="h-3.5 w-3.5" />
              Tablet
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-xs transition-colors ${
                viewport === 'mobile'
                  ? 'bg-[var(--white-btn)] text-[var(--white-btn-ink)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Mobile
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={factoryFolderUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-[var(--line-2)] px-2.5 py-1 font-mono text-xs text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              <FolderGit2 className="h-3 w-3" />
              Git folder
            </a>
            <a
              href={template.previewHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-[var(--line-2)] px-2.5 py-1 font-mono text-xs text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              Full preview <ExternalLink className="h-3 w-3" />
            </a>
            {template.downloadUrl && (
              <a
                href={template.downloadUrl}
                download
                className="inline-flex items-center gap-1.5 rounded bg-[var(--white-btn)] px-3 py-1 font-mono text-xs font-medium text-[var(--white-btn-ink)] transition-colors hover:bg-[var(--purple)] hover:text-[#121110]"
              >
                <Download className="h-3.5 w-3.5" />
                ZIP ({formatBytes(template.zipSizeBytes)})
              </a>
            )}
          </div>
        </div>

        <div className="flex justify-center bg-[#060010] p-0 sm:p-4">
          <div
            className={`tpl-preview-frame-wrap ${
              viewport === 'mobile'
                ? 'max-w-[390px] sm:rounded border'
                : viewport === 'tablet'
                  ? 'max-w-[768px] sm:rounded border'
                  : 'max-w-full'
            }`}
          >
            <iframe
              src={template.previewHref}
              title={`${template.displayName} live preview`}
              className="h-[640px] w-full border-0 bg-[#060010]"
            />
          </div>
        </div>
      </section>

      {template.sections.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold tracking-tight">X-Ray Section Inspector</h2>
            <span className="font-mono text-xs text-[var(--muted-2)]">
              {template.sections.length} modular sections
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
            <div className="space-y-1 rounded-lg border border-[var(--line)] bg-[var(--panel)] p-2">
              {template.sections.map((sec, idx) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedSectionId(sec.id)}
                  className={`flex w-full items-center gap-2.5 rounded px-3 py-2 text-left text-xs transition-colors ${
                    sec.id === section?.id
                      ? 'bg-[var(--white-btn)] font-medium text-[var(--white-btn-ink)]'
                      : 'text-[var(--muted)] hover:bg-[var(--chip)] hover:text-[var(--ink)]'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-60">{String(idx + 1).padStart(2, '0')}</span>
                  <span className="truncate">{sec.name}</span>
                </button>
              ))}
            </div>

            {section && (
              <div className="code-card mt-0 min-w-0">
                <div className="code-top">
                  <div className="min-w-0">
                    <span className="font-mono text-xs text-[#f6f3ec]">{section.name}</span>
                    {section.description && (
                      <p className="mt-0.5 text-[11px] text-[#a6a198]">{section.description}</p>
                    )}
                  </div>
                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      className={`flavor ${tab === 'code' ? 'is-active' : ''}`}
                      onClick={() => setTab('code')}
                    >
                      TSX
                    </button>
                    {section.aiPrompt && (
                      <button
                        type="button"
                        className={`flavor inline-flex items-center gap-1 ${tab === 'prompt' ? 'is-active' : ''}`}
                        onClick={() => setTab('prompt')}
                      >
                        <Sparkles className="h-3 w-3" />
                        Prompt
                      </button>
                    )}
                    <button
                      type="button"
                      className={`copy inline-flex items-center gap-1.5 ${copied === section.id ? 'ok' : ''}`}
                      onClick={() =>
                        void copy(tab === 'code' ? section.code : section.aiPrompt, section.id)
                      }
                    >
                      {copied === section.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copied === section.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                {tab === 'code' ? (
                  <pre
                    className="code max-h-[500px] overflow-auto"
                    dangerouslySetInnerHTML={{ __html: codeHtml(section.code) }}
                  />
                ) : (
                  <pre className="max-h-[500px] overflow-auto whitespace-pre-wrap p-5 font-mono text-xs leading-relaxed text-[#d7d2e2]">
                    {section.aiPrompt}
                  </pre>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {template.promptMd && (
        <section className="code-card">
          <div className="code-top">
            <span className="inline-flex items-center gap-2 font-mono text-xs text-[#f6f3ec]">
              <Sparkles className="h-3.5 w-3.5 text-[#ff6a42]" />
              Template Architecture Prompt (prompt.md)
            </span>
            <button
              type="button"
              className={`copy inline-flex items-center gap-1.5 ${copied === 'tpl-prompt' ? 'ok' : ''}`}
              onClick={() => void copy(template.promptMd, 'tpl-prompt')}
            >
              {copied === 'tpl-prompt' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied === 'tpl-prompt' ? 'Copied' : 'Copy prompt'}
            </button>
          </div>
          <pre className="max-h-[400px] overflow-auto whitespace-pre-wrap p-5 font-mono text-xs leading-relaxed text-[#d7d2e2]">
            {template.promptMd}
          </pre>
        </section>
      )}
    </div>
  );
}
