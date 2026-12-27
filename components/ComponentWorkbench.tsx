'use client';

import Link from 'next/link';
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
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
  RotateCcw,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import {
  SITE_URL,
  type FactoryComponent,
} from '@/src/generated/catalog';
import { COMPONENT_DEMO_MAP, COMPONENT_LIVE_MAP } from '@/src/generated/component-demos';
import { codeHtml } from '@/app/lib/highlight';
import {
  applyCustomizerOverrides,
  buildComponentPrompt,
} from '@/lib/codeCustomizer';
import { openComponentSandbox } from '@/lib/stackblitz';
import { downloadComponentZip } from '@/lib/zipBuilder';
import OpticalFallbackCanvas from './OpticalFallbackCanvas';
import { useWorkspace } from './WorkspaceProvider';

type BackdropMode = 'dark' | 'light' | 'grid';
type PkgManager = 'npm' | 'pnpm' | 'bun' | 'yarn';

const PKG_MANAGERS: PkgManager[] = ['npm', 'pnpm', 'bun', 'yarn'];

function runnerPrefix(pm: PkgManager): string {
  if (pm === 'pnpm') return 'pnpm dlx';
  if (pm === 'bun') return 'bunx --bun';
  if (pm === 'yarn') return 'yarn dlx';
  return 'npx';
}

function downloadSingleFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

class StageBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface RegistryFile {
  path: string;
  content: string;
}

export default function ComponentWorkbench({
  component,
}: {
  component: FactoryComponent;
}) {
  const { theme, mode, inspectorOpen, setInspectorOpen } = useWorkspace();

  const defaults = useMemo(() => {
    const out: Record<string, string | number | boolean> = {};
    for (const p of component.propsSchema) {
      out[p.name] = p.defaultValue;
    }
    return out;
  }, [component.propsSchema]);

  const initialAccent =
    typeof defaults.primaryColor === 'string' && defaults.primaryColor.startsWith('#')
      ? defaults.primaryColor
      : '#3B82F6';

  const [propValues, setPropValues] = useState<Record<string, string | number | boolean>>(defaults);
  const [accentColor, setAccentColor] = useState(initialAccent);
  const [cornerRadius, setCornerRadius] = useState(16);
  const [backdrop, setBackdrop] = useState<BackdropMode>('dark');
  const [reducedPreview, setReducedPreview] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const availableVariants = component.variants.length ? component.variants : ['TS-TW'];
  const [variant, setVariant] = useState(availableVariants[0]);
  const [variantDrawerOpen, setVariantDrawerOpen] = useState(false);
  const [pm, setPm] = useState<PkgManager>('npm');
  const [fileCache, setFileCache] = useState<Record<string, RegistryFile[]>>({});
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [zipBusy, setZipBusy] = useState(false);
  const [zipError, setZipError] = useState('');

  const overrides = useMemo(
    () => ({ accentColor, cornerRadius }),
    [accentColor, cornerRadius],
  );

  const loadVariantFiles = useCallback(
    async (targetVariant: string): Promise<RegistryFile[]> => {
      if (fileCache[targetVariant]) return fileCache[targetVariant];
      setLoadingFiles(true);
      try {
        const res = await fetch(`/r/${component.folderName}-${targetVariant}.json`);
        if (!res.ok) return [];
        const payload = (await res.json()) as { files?: RegistryFile[] };
        const files = payload.files ?? [];
        setFileCache((prev) => ({ ...prev, [targetVariant]: files }));
        return files;
      } catch {
        return [];
      } finally {
        setLoadingFiles(false);
      }
    },
    [component.folderName, fileCache],
  );

  useEffect(() => {
    void loadVariantFiles(variant);
  }, [variant, loadVariantFiles]);

  const currentFiles = fileCache[variant] ?? [];
  const mergedSource = useMemo(
    () =>
      applyCustomizerOverrides(
        currentFiles.map((f) => f.content).join('\n\n'),
        overrides,
      ),
    [currentFiles, overrides],
  );

  const flashCopied = (key: string) => {
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1600);
  };

  const handleCopyPrompt = async () => {
    try {
      const files = currentFiles.length ? currentFiles : await loadVariantFiles(variant);
      const source = files.map((f) => f.content).join('\n\n');
      const prompt = buildComponentPrompt(component, {
        variant,
        sourceCode: source,
        overrides,
      });
      await navigator.clipboard.writeText(prompt);
      flashCopied('prompt');
    } catch {
      // ignore
    }
  };

  const handleCopyCode = async () => {
    try {
      const files = currentFiles.length ? currentFiles : await loadVariantFiles(variant);
      const text = applyCustomizerOverrides(
        files.map((f) => f.content).join('\n\n'),
        overrides,
      );
      await navigator.clipboard.writeText(text);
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
      await downloadComponentZip(component, variant, overrides);
      flashCopied('zip');
    } catch (err) {
      setZipError(err instanceof Error ? err.message : 'ZIP download failed.');
    } finally {
      setZipBusy(false);
    }
  };

  const handleOpenSandbox = async () => {
    const files = currentFiles.length ? currentFiles : await loadVariantFiles('TS-TW');
    const main = files[0]?.content ?? '';
    if (!main) return;
    openComponentSandbox(component, main, overrides);
  };

  const handleAccentChange = (hex: string) => {
    setAccentColor(hex);
    if ('primaryColor' in propValues) {
      setPropValues((prev) => ({ ...prev, primaryColor: hex }));
    }
  };

  const exec = runnerPrefix(pm);
  const registryUrl = `${SITE_URL}/r/${component.folderName}-${variant}.json`;
  const shadcnCmd = `${exec} shadcn@latest add ${registryUrl}`;
  const jsrepoCmd = `${exec} jsrepo add ${registryUrl}`;
  const ext = variant.startsWith('TS') ? 'tsx' : 'jsx';
  const rawBase = `https://raw.githubusercontent.com/siiyad/pixel-kit-factory/main/registry/components/${component.factoryCategory}/${component.folderName}/${variant}`;
  const curlCmd = variant.endsWith('CSS')
    ? `curl -fsSLO ${rawBase}/${component.folderName}.${ext} && curl -fsSLO ${rawBase}/${component.folderName}.css`
    : `curl -fsSLO ${rawBase}/${component.folderName}.${ext}`;

  const LiveComp =
    component.category === 'backgrounds'
      ? COMPONENT_LIVE_MAP[component.slug] || COMPONENT_DEMO_MAP[component.slug]
      : COMPONENT_DEMO_MAP[component.slug] || COMPONENT_LIVE_MAP[component.slug];

  const effectiveProps = useMemo(() => {
    const next = { ...propValues };
    if (reducedPreview && 'speed' in next) {
      next.speed = 0;
    }
    if (reducedPreview && 'interactive' in next) {
      next.interactive = false;
    }
    return next;
  }, [propValues, reducedPreview]);

  const backdropStyle =
    backdrop === 'light'
      ? { backgroundColor: '#F2F5F8' }
      : backdrop === 'grid'
        ? undefined
        : { backgroundColor: '#060913' };

  return (
    <main
      className={`relative h-dvh w-full overflow-hidden ${backdrop === 'grid' ? 'stage-backdrop-grid' : ''}`}
      style={backdropStyle}
    >
      {/* ===== FULL-BLEED INTERACTIVE COMPONENT STAGE ===== */}
      <div className="absolute inset-0">
        {LiveComp ? (
          <div className="pk-stage-slot h-full w-full" key={replayKey}>
            <StageBoundary fallback={<OpticalFallbackCanvas theme={theme} />}>
              <LiveComp {...effectiveProps} />
            </StageBoundary>
          </div>
        ) : (
          <OpticalFallbackCanvas theme={theme} />
        )}
      </div>

      {/* ===== TOP-CENTER FLOATING STAGE CONTROLS ===== */}
      <div className="pointer-events-none fixed inset-x-0 top-[4.6rem] z-30 flex justify-center px-3 md:top-5">
        <div className="lg-pill pointer-events-auto flex items-center gap-1 p-1">
          <button
            type="button"
            onClick={() => setReplayKey((k) => k + 1)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors"
            style={{ color: 'var(--text-primary)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Replay</span>
          </button>

          <span className="h-4 w-px" style={{ background: 'var(--divider)' }} aria-hidden="true" />

          <div role="group" aria-label="Stage backdrop" className="flex items-center gap-0.5">
            {(['dark', 'light', 'grid'] as const).map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={backdrop === b}
                onClick={() => setBackdrop(b)}
                className="relative h-8 rounded-full px-2.5 text-[12px] font-medium capitalize transition-colors"
                style={{
                  color: backdrop === b ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                {backdrop === b && (
                  <motion.span
                    layoutId="comp-backdrop-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                    className="absolute inset-0 rounded-full"
                    style={{ background: 'var(--control-bg-active)' }}
                  />
                )}
                <span className="relative z-10">{b}</span>
              </button>
            ))}
          </div>

          <span className="h-4 w-px" style={{ background: 'var(--divider)' }} aria-hidden="true" />

          <button
            type="button"
            aria-pressed={reducedPreview}
            onClick={() => setReducedPreview((prev) => !prev)}
            className="h-8 rounded-full px-3 text-[12px] font-medium transition-colors"
            style={{
              background: reducedPreview ? 'var(--accent-soft)' : 'transparent',
              color: reducedPreview ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            <span className="hidden sm:inline">Reduced Motion</span>
            <span className="sm:hidden">Motion</span>
          </button>
        </div>
      </div>

      {/* ===== FLOATING BOTTOM-RIGHT INSPECTOR (Collapsible with I) ===== */}
      <aside
        aria-label="Component Workbench Inspector"
        className="fixed inset-x-3 bottom-3 z-30 md:inset-x-auto md:bottom-5 md:right-5 md:w-[360px]"
      >
        <AnimatePresence mode="wait" initial={false}>
          {!inspectorOpen ? (
            <motion.div
              key="wb-collapsed"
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
              key="wb-open"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="lg-panel max-h-[62dvh] overflow-y-auto p-4 md:max-h-[calc(100dvh-110px)]"
              style={{ background: 'var(--glass-strong)' }}
            >
              {/* Header */}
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
                    {component.displayName}
                  </h1>
                  <p className="mt-0.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                    {component.categoryLabel}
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

              {mode === 'vibe' ? (
                /* ===== VIBE MODE ===== */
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

                    <label className="flex items-center justify-between gap-3 text-[12px]">
                      <span style={{ color: 'var(--text-secondary)' }}>Accent color</span>
                      <span className="flex items-center gap-2">
                        <input
                          type="color"
                          value={accentColor.slice(0, 7)}
                          onChange={(e) => handleAccentChange(e.target.value)}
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

                  {/* Primary Actions */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyPrompt()}
                      className="lg-btn lg-btn-accent col-span-2"
                    >
                      {copiedKey === 'prompt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedKey === 'prompt' ? 'AI Prompt copied' : 'Copy AI Prompt'}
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
                      onClick={() => void handleOpenSandbox()}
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
                /* ===== DEV MODE ===== */
                <div className="mt-4 space-y-4">
                  {/* Full Live Props Schema */}
                  {component.propsSchema.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                          Props
                        </span>
                        <button
                          type="button"
                          onClick={() => setPropValues(defaults)}
                          className="text-[11px] hover:opacity-80"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Reset
                        </button>
                      </div>
                      {component.propsSchema.map((field) => {
                        const current = propValues[field.name] ?? field.defaultValue;
                        if (field.type === 'number') {
                          return (
                            <label key={field.name} className="block space-y-1">
                              <div className="flex items-center justify-between text-[11.5px]">
                                <span style={{ color: 'var(--text-secondary)' }}>{field.label}</span>
                                <span className="tnum font-mono text-[11px]" style={{ color: 'var(--text-primary)' }}>
                                  {Number(current).toFixed(field.step && field.step < 1 ? 1 : 0)}
                                </span>
                              </div>
                              <input
                                type="range"
                                className="lg-slider"
                                min={field.min ?? 0}
                                max={field.max ?? 10}
                                step={field.step ?? 0.1}
                                value={Number(current)}
                                onChange={(e) =>
                                  setPropValues((prev) => ({
                                    ...prev,
                                    [field.name]: Number(e.target.value),
                                  }))
                                }
                              />
                            </label>
                          );
                        }
                        if (field.type === 'color') {
                          return (
                            <label key={field.name} className="flex items-center justify-between text-[11.5px]">
                              <span style={{ color: 'var(--text-secondary)' }}>{field.label}</span>
                              <span className="flex items-center gap-1.5">
                                <input
                                  type="color"
                                  value={String(current).slice(0, 7)}
                                  onChange={(e) =>
                                    setPropValues((prev) => ({
                                      ...prev,
                                      [field.name]: e.target.value,
                                    }))
                                  }
                                  className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                                />
                                <code className="font-mono text-[10.5px]" style={{ color: 'var(--text-primary)' }}>
                                  {String(current)}
                                </code>
                              </span>
                            </label>
                          );
                        }
                        if (field.type === 'boolean') {
                          return (
                            <label key={field.name} className="flex cursor-pointer items-center justify-between text-[11.5px]">
                              <span style={{ color: 'var(--text-secondary)' }}>{field.label}</span>
                              <input
                                type="checkbox"
                                checked={Boolean(current)}
                                onChange={(e) =>
                                  setPropValues((prev) => ({
                                    ...prev,
                                    [field.name]: e.target.checked,
                                  }))
                                }
                                className="h-4 w-4 accent-[var(--accent)]"
                              />
                            </label>
                          );
                        }
                        return null;
                      })}
                    </div>
                  )}

                  {/* Hidden-by-default Variant Drawer: TS-TW | JS-TW | TS-CSS | JS-CSS */}
                  <div
                    className="rounded-[16px]"
                    style={{
                      background: 'var(--control-bg)',
                      border: '1px solid var(--divider)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setVariantDrawerOpen((prev) => !prev)}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-[12px] font-medium"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Code2 className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                        Variants &amp; Source ({variant})
                      </span>
                      {variantDrawerOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {variantDrawerOpen && (
                      <div className="space-y-2.5 px-3 pb-3">
                        <div className="flex flex-wrap gap-1">
                          {availableVariants.map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setVariant(v)}
                              className="rounded-full px-2.5 py-1 font-mono text-[10.5px] font-medium transition-colors"
                              style={{
                                background: v === variant ? 'var(--accent)' : 'var(--control-bg)',
                                color: v === variant ? 'var(--accent-ink)' : 'var(--text-secondary)',
                              }}
                            >
                              {v}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopyCode()}
                            className="lg-btn flex-1 py-1.5 text-[11.5px]"
                          >
                            {copiedKey === 'code' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            {copiedKey === 'code' ? 'Copied' : 'Copy'}
                          </button>
                          {currentFiles[0] && (
                            <button
                              type="button"
                              onClick={() => {
                                const name = currentFiles[0].path.split('/').pop() || `${component.folderName}.${ext}`;
                                downloadSingleFile(
                                  name,
                                  applyCustomizerOverrides(currentFiles[0].content, overrides),
                                );
                              }}
                              className="lg-btn flex-1 py-1.5 text-[11.5px]"
                            >
                              <Download className="h-3 w-3" />
                              File
                            </button>
                          )}
                        </div>

                        {loadingFiles && !mergedSource ? (
                          <div className="py-3 text-center font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            Loading…
                          </div>
                        ) : (
                          <pre
                            className="lg-code max-h-52 overflow-auto rounded-[12px]"
                            dangerouslySetInnerHTML={{ __html: codeHtml(mergedSource) }}
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {/* Shell / CLI */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                        <Terminal className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                        CLI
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

                    {[
                      { id: 'shadcn', label: 'shadcn', cmd: shadcnCmd },
                      { id: 'jsrepo', label: 'jsrepo', cmd: jsrepoCmd },
                      { id: 'curl', label: 'curl', cmd: curlCmd },
                    ].map((row) => (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => void handleCopyText(row.cmd, row.id)}
                        className="flex w-full items-center gap-2 rounded-[12px] px-2.5 py-2 text-left font-mono text-[10px]"
                        style={{
                          background: 'var(--code-bg)',
                          color: 'var(--code-ink)',
                          border: '1px solid var(--divider)',
                        }}
                      >
                        <span className="shrink-0 opacity-60">{row.label}</span>
                        <span className="flex-1 truncate">{row.cmd}</span>
                        {copiedKey === row.id ? (
                          <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3 shrink-0 opacity-60" />
                        )}
                      </button>
                    ))}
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
                        {component.dependencies.join(', ') || 'None'}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline">Size: </dt>
                      <dd className="tnum inline font-mono" style={{ color: 'var(--text-secondary)' }}>
                        {component.bundleKB.toFixed(1)} KB
                      </dd>
                    </div>
                    <div>
                      <dt className="inline">License: </dt>
                      <dd className="inline font-mono" style={{ color: 'var(--text-secondary)' }}>
                        {component.license}
                      </dd>
                    </div>
                    {component.attribution && (
                      <div className="col-span-2 truncate">
                        <dt className="inline">Attribution: </dt>
                        <dd className="inline" style={{ color: 'var(--text-secondary)' }}>
                          {component.attribution}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </aside>
    </main>
  );
}
