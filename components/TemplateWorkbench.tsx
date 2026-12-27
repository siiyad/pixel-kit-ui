'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
  Monitor,
  Scan,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Terminal,
  X,
} from 'lucide-react';
import type { FactoryTemplate } from '@/src/generated/catalog';
import { codeHtml } from '@/app/lib/highlight';
import {
  applyCustomizerOverrides,
  buildTemplatePrompt,
} from '@/lib/codeCustomizer';
import { openTemplateSandbox } from '@/lib/stackblitz';
import { downloadTemplateZip } from '@/lib/zipBuilder';
import { useWorkspace } from './WorkspaceProvider';

type ViewportMode = 'desktop' | 'tablet' | 'mobile';
type PkgManager = 'npm' | 'pnpm' | 'bun' | 'yarn';

const PKG_MANAGERS: PkgManager[] = ['npm', 'pnpm', 'bun', 'yarn'];

function runnerPrefix(pm: PkgManager): string {
  if (pm === 'pnpm') return 'pnpm dlx';
  if (pm === 'bun') return 'bunx --bun';
  if (pm === 'yarn') return 'yarn dlx';
  return 'npx';
}

export default function TemplateWorkbench({
  template,
}: {
  template: FactoryTemplate;
}) {
  const { mode, inspectorOpen, setInspectorOpen } = useWorkspace();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [xray, setXray] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [showSectionCode, setShowSectionCode] = useState(false);
  const [pm, setPm] = useState<PkgManager>('npm');

  const [accentColor, setAccentColor] = useState('#3B82F6');
  const [cornerRadius, setCornerRadius] = useState(16);
  const [copiedKey, setCopiedKey] = useState('');
  const [zipBusy, setZipBusy] = useState(false);
  const [zipError, setZipError] = useState('');

  const overrides = useMemo(
    () => ({ accentColor, cornerRadius }),
    [accentColor, cornerRadius],
  );

  const selectedSection = useMemo(
    () => template.sections.find((s) => s.id === selectedSectionId) ?? null,
    [template.sections, selectedSectionId],
  );

  // Sync X-Ray toggle into same-origin preview iframe
  const syncXrayToIframe = (next: boolean) => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'pk-xray-toggle', enabled: next },
      window.location.origin,
    );
  };

  useEffect(() => {
    syncXrayToIframe(xray);
  }, [xray]);

  // Listen for section clicks from X-Ray overlay inside iframe
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'pk-xray-select' && typeof e.data.name === 'string') {
        const match = template.sections.find(
          (s) => s.name.toLowerCase() === e.data.name.toLowerCase(),
        );
        if (match) {
          setSelectedSectionId(match.id);
          setInspectorOpen(true);
        }
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [template.sections, setInspectorOpen]);

  const flashCopied = (key: string) => {
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1600);
  };

  const handleCopyPrompt = async () => {
    try {
      const text = buildTemplatePrompt(template, {
        section: selectedSection,
        overrides,
      });
      await navigator.clipboard.writeText(text);
      flashCopied('prompt');
    } catch {
      // ignore
    }
  };

  const handleCopyCode = async () => {
    try {
      const raw = selectedSection
        ? selectedSection.code
        : template.sections
            .map((s) => `// --- ${s.name}.tsx ---\n${s.code}`)
            .join('\n\n');
      await navigator.clipboard.writeText(applyCustomizerOverrides(raw, overrides));
      flashCopied('code');
    } catch {
      // ignore
    }
  };

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      flashCopied(key);
    } catch {
      // ignore
    }
  };

  const handleDownloadZip = async () => {
    if (zipBusy) return;
    setZipBusy(true);
    setZipError('');
    try {
      await downloadTemplateZip(template, overrides);
      flashCopied('zip');
    } catch (err) {
      setZipError(err instanceof Error ? err.message : 'ZIP download failed.');
    } finally {
      setZipBusy(false);
    }
  };

  const exec = runnerPrefix(pm);
  const gigetCmd = `${exec} giget@latest gh:siiyad/pixel-kit-factory/registry/templates/${template.slug} my-app`;
  const frameWidth =
    viewport === 'mobile' ? '390px' : viewport === 'tablet' ? '768px' : '1440px';

  return (
    <main
      className="relative h-dvh w-full overflow-hidden"
      style={{ backgroundColor: 'var(--canvas)' }}
    >
      {/* ===== TOP-CENTER FLOATING RESPONSIVE BAR ===== */}
      <div className="pointer-events-none fixed inset-x-0 top-[4.6rem] z-40 flex justify-center px-3 md:top-5">
        <div className="lg-pill no-scrollbar pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto p-1">
          {[
            { id: 'desktop' as const, label: 'Desktop (1440)', short: '1440', Icon: Monitor },
            { id: 'tablet' as const, label: 'Tablet (768)', short: '768', Icon: Tablet },
            { id: 'mobile' as const, label: 'Mobile (390)', short: '390', Icon: Smartphone },
          ].map((vp) => {
            const selected = viewport === vp.id;
            const Icon = vp.Icon;
            return (
              <button
                key={vp.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setViewport(vp.id)}
                className="relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors"
                style={{
                  color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                {selected && (
                  <motion.span
                    layoutId="tpl-vp-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                    className="absolute inset-0 rounded-full"
                    style={{ background: 'var(--control-bg-active)' }}
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10 hidden sm:inline">{vp.label}</span>
                <span className="relative z-10 tnum sm:hidden">{vp.short}</span>
              </button>
            );
          })}

          <span className="mx-1 h-4 w-px shrink-0" style={{ background: 'var(--divider)' }} aria-hidden="true" />

          <button
            type="button"
            aria-pressed={xray}
            onClick={() => setXray((prev) => !prev)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors"
            style={{
              background: xray ? 'var(--accent)' : 'transparent',
              color: xray ? 'var(--accent-ink)' : 'var(--text-secondary)',
            }}
          >
            <Scan className="h-3.5 w-3.5" aria-hidden="true" />
            <span>X-Ray</span>
          </button>

          <button
            type="button"
            aria-pressed={fullscreen}
            onClick={() => setFullscreen((prev) => !prev)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors"
            style={{ color: 'var(--text-secondary)' }}
            aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{fullscreen ? 'Exit' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* ===== CENTERED FLAT RESPONSIVE IFRAME STAGE (ZERO 3D SKEW) ===== */}
      <div
        className={`flex h-full w-full items-center justify-center transition-[padding] duration-200 ${
          fullscreen
            ? 'p-0 pt-16'
            : 'px-3 pt-28 pb-20 md:px-6 md:pt-20 md:pb-6'
        }`}
      >
        <div
          className={`h-full max-w-full overflow-hidden ${fullscreen ? 'rounded-none' : 'rounded-[22px]'}`}
          style={{
            width: fullscreen ? '100%' : frameWidth,
            border: fullscreen ? 'none' : '1px solid var(--rim-strong)',
            boxShadow: fullscreen ? 'none' : 'var(--shadow-glass)',
            background: '#060913',
          }}
        >
          <iframe
            ref={iframeRef}
            src={template.previewHref}
            onLoad={() => syncXrayToIframe(xray)}
            title={`${template.displayName} live template preview`}
            className="h-full w-full border-0 bg-[#060913]"
          />
        </div>
      </div>

      {/* X-Ray Active Hint Pill */}
      {xray && !fullscreen && (
        <div className="pointer-events-none fixed bottom-5 left-5 z-30 hidden md:block">
          <div className="lg-pill px-3.5 py-2 text-[12px]" style={{ color: 'var(--text-primary)' }}>
            Hover and click any section inside the preview to inspect its code or AI prompt.
          </div>
        </div>
      )}

      {/* ===== FLOATING BOTTOM-RIGHT INSPECTOR (Collapsible with I) ===== */}
      {!fullscreen && (
        <aside
          aria-label="Template Workbench Inspector"
          className="fixed inset-x-3 bottom-3 z-30 md:inset-x-auto md:bottom-5 md:right-5 md:w-[360px]"
        >
          <AnimatePresence mode="wait" initial={false}>
            {!inspectorOpen ? (
              <motion.div
                key="tpl-collapsed"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                className="flex justify-end"
              >
                <button
                  type="button"
                  onClick={() => setInspectorOpen(true)}
                  className="lg-pill inline-flex h-10 items-center gap-2 px-4 text-[12.5px] font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span>Inspector</span>
                  <kbd
                    className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                    style={{ background: 'var(--control-bg)', color: 'var(--text-muted)' }}
                  >
                    I
                  </kbd>
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="tpl-open"
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                className="lg-panel max-h-[60dvh] overflow-y-auto p-4 md:max-h-[calc(100dvh-110px)]"
                style={{ background: 'var(--glass-strong)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href="/library"
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium transition-opacity hover:opacity-80"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <ArrowLeft className="h-3 w-3" />
                      Library
                    </Link>
                    <h1
                      className="mt-1 truncate text-[17px] font-semibold tracking-[-0.02em]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {template.displayName}
                    </h1>
                    <p className="mt-0.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                      Website · {template.sectionNames.length} sections
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setInspectorOpen(false)}
                    aria-label="Collapse inspector"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                    style={{ background: 'var(--control-bg)', color: 'var(--text-secondary)' }}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Selected X-Ray Section Chip */}
                {selectedSection && (
                  <div
                    className="mt-3 flex items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-[12px]"
                    style={{
                      background: 'var(--accent-soft)',
                      border: '1px solid var(--accent-rim)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span className="truncate font-medium">
                      Section: {selectedSection.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedSectionId('')}
                      aria-label="Clear selected section"
                      className="rounded-full p-0.5 hover:opacity-75"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {mode === 'vibe' ? (
                  <div className="mt-4 space-y-4">
                    {/* Live Customizer */}
                    <div
                      className="space-y-3 rounded-[16px] p-3"
                      style={{
                        background: 'var(--control-bg)',
                        border: '1px solid var(--divider)',
                      }}
                    >
                      <div className="text-[11.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                        Live Customizer
                      </div>
                      <label className="flex items-center justify-between text-[12px]">
                        <span style={{ color: 'var(--text-secondary)' }}>Accent color</span>
                        <span className="flex items-center gap-2">
                          <input
                            type="color"
                            value={accentColor}
                            onChange={(e) => setAccentColor(e.target.value)}
                            className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                          />
                          <code className="font-mono text-[11px]" style={{ color: 'var(--text-primary)' }}>
                            {accentColor}
                          </code>
                        </span>
                      </label>
                      <label className="block space-y-1.5">
                        <div className="flex items-center justify-between text-[12px]">
                          <span style={{ color: 'var(--text-secondary)' }}>Corner radius</span>
                          <span className="tnum font-mono text-[11px]" style={{ color: 'var(--text-primary)' }}>
                            {cornerRadius}px
                          </span>
                        </div>
                        <input
                          type="range"
                          className="lg-slider"
                          min={0}
                          max={32}
                          step={2}
                          value={cornerRadius}
                          onChange={(e) => setCornerRadius(Number(e.target.value))}
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyPrompt()}
                        className="lg-btn lg-btn-accent col-span-2"
                      >
                        {copiedKey === 'prompt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedKey === 'prompt'
                          ? 'Copied'
                          : selectedSection
                            ? `Copy ${selectedSection.name} Prompt`
                            : 'Copy AI Prompt'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode()}
                        className="lg-btn"
                      >
                        {copiedKey === 'code' ? <Check className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
                        {copiedKey === 'code' ? 'Copied' : 'Copy Code'}
                      </button>
                      <button
                        type="button"
                        disabled={zipBusy}
                        onClick={() => void handleDownloadZip()}
                        className="lg-btn disabled:opacity-60"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {zipBusy ? 'Packing…' : copiedKey === 'zip' ? 'Saved' : 'Download ZIP'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openTemplateSandbox(template, overrides)}
                        className="lg-btn col-span-2"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open Sandbox
                      </button>
                    </div>

                    {zipError && (
                      <p className="text-[11px] text-rose-400" role="alert">
                        {zipError}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    {/* Sections List */}
                    <div className="space-y-1.5">
                      <div className="text-[11.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                        Sections ({template.sections.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {template.sections.map((sec) => {
                          const active = sec.id === selectedSectionId;
                          return (
                            <button
                              key={sec.id}
                              type="button"
                              onClick={() => setSelectedSectionId(active ? '' : sec.id)}
                              className="rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
                              style={{
                                background: active ? 'var(--accent)' : 'var(--control-bg)',
                                color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                              }}
                            >
                              {sec.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Collapsible Code Preview */}
                    {selectedSection && (
                      <div
                        className="rounded-[16px]"
                        style={{
                          background: 'var(--control-bg)',
                          border: '1px solid var(--divider)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setShowSectionCode((prev) => !prev)}
                          className="flex w-full items-center justify-between px-3 py-2 text-[12px] font-medium"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          <span>{selectedSection.name}.tsx</span>
                          {showSectionCode ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                        {showSectionCode && (
                          <div className="space-y-2 px-3 pb-3">
                            <button
                              type="button"
                              onClick={() => void handleCopyCode()}
                              className="lg-btn w-full py-1.5 text-[11.5px]"
                            >
                              {copiedKey === 'code' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                              {copiedKey === 'code' ? 'Copied' : 'Copy Section'}
                            </button>
                            <pre
                              className="lg-code max-h-48 overflow-auto rounded-[12px]"
                              dangerouslySetInnerHTML={{
                                __html: codeHtml(
                                  applyCustomizerOverrides(selectedSection.code, overrides),
                                ),
                              }}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* giget CLI */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                          <Terminal className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                          Pull via giget
                        </span>
                        <div className="flex items-center gap-0.5 rounded-full p-0.5" style={{ background: 'var(--control-bg)' }}>
                          {PKG_MANAGERS.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setPm(m)}
                              className="rounded-full px-2 py-0.5 font-mono text-[10px]"
                              style={{
                                background: pm === m ? 'var(--control-bg-active)' : 'transparent',
                                color: pm === m ? 'var(--text-primary)' : 'var(--text-muted)',
                              }}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleCopyText(gigetCmd, 'giget')}
                        className="flex w-full items-center gap-2 rounded-[12px] px-2.5 py-2 text-left font-mono text-[10px]"
                        style={{
                          background: 'var(--code-bg)',
                          color: 'var(--code-ink)',
                          border: '1px solid var(--divider)',
                        }}
                      >
                        <span className="flex-1 truncate">{gigetCmd}</span>
                        {copiedKey === 'giget' ? (
                          <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3 shrink-0 opacity-60" />
                        )}
                      </button>
                    </div>

                    {/* Understated Metadata */}
                    <dl
                      className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 text-[11px]"
                      style={{
                        borderTop: '1px solid var(--divider)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <div>
                        <dt className="inline">Deps: </dt>
                        <dd className="inline font-mono" style={{ color: 'var(--text-secondary)' }}>
                          {template.dependencies.join(', ') || 'None'}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline">Size: </dt>
                        <dd className="tnum inline font-mono" style={{ color: 'var(--text-secondary)' }}>
                          {template.bundleKB.toFixed(1)} KB
                        </dd>
                      </div>
                      <div>
                        <dt className="inline">License: </dt>
                        <dd className="inline font-mono" style={{ color: 'var(--text-secondary)' }}>
                          {template.license}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </aside>
      )}
    </main>
  );
}
