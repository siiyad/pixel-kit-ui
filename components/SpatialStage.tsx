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
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  FileText,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import {
  FACTORY_COMPONENTS,
  FACTORY_TEMPLATES,
  SITE_URL,
  type FactoryComponent,
  type FactoryTemplate,
} from '@/src/generated/catalog';
import { COMPONENT_DEMO_MAP, COMPONENT_LIVE_MAP } from '@/src/generated/component-demos';
import { buildComponentPrompt, buildTemplatePrompt } from '@/lib/codeCustomizer';
import { downloadComponentZip, downloadTemplateZip } from '@/lib/zipBuilder';
import OpticalFallbackCanvas from './OpticalFallbackCanvas';
import { useWorkspace } from './WorkspaceProvider';

type StageItem =
  | { kind: 'component'; id: string; data: FactoryComponent }
  | { kind: 'template'; id: string; data: FactoryTemplate };

class StageErrorBoundary extends Component<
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

function getArcOffset(index: number, total: number) {
  if (total <= 1) return { x: 0, y: 0 };
  const t = index / Math.max(1, total - 1);
  // Subtle curved orbital rise with zero bitmap rotation aliasing on 1px glass rims
  const x = index * 4;
  const y = -Math.round(Math.sin(t * Math.PI) * 14);
  return { x, y };
}

export default function SpatialStage() {
  const { theme, mode, inspectorOpen, setInspectorOpen } = useWorkspace();

  const featured = useMemo<StageItem[]>(() => {
    const comps: StageItem[] = FACTORY_COMPONENTS.map((c) => ({
      kind: 'component',
      id: `comp:${c.slug}`,
      data: c,
    }));
    const tpls: StageItem[] = FACTORY_TEMPLATES.map((t) => ({
      kind: 'template',
      id: `tpl:${t.slug}`,
      data: t,
    }));
    return [...comps, ...tpls].slice(0, 6);
  }, []);

  const [activeId, setActiveId] = useState<string>(featured[0]?.id ?? '');
  const active = featured.find((item) => item.id === activeId) ?? featured[0] ?? null;

  const [propValues, setPropValues] = useState<Record<string, string | number | boolean>>({});
  const [promptPreviewOpen, setPromptPreviewOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [zipBusy, setZipBusy] = useState(false);
  const [zipError, setZipError] = useState('');
  const [sourceCache, setSourceCache] = useState<Record<string, string>>({});
  const [hoveredArcId, setHoveredArcId] = useState<string | null>(null);

  // Sync default props when active component changes
  useEffect(() => {
    if (!active || active.kind !== 'component') {
      setPropValues({});
      return;
    }
    const defaults: Record<string, string | number | boolean> = {};
    for (const p of active.data.propsSchema) {
      defaults[p.name] = p.defaultValue;
    }
    setPropValues(defaults);
    setPromptPreviewOpen(false);
    setZipError('');
  }, [active]);

  // Arrow keys cycle featured arc items when not typing
  useEffect(() => {
    if (featured.length < 2) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) {
        return;
      }
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const idx = featured.findIndex((i) => i.id === activeId);
      const nextIdx =
        e.key === 'ArrowRight'
          ? (idx + 1) % featured.length
          : (idx - 1 + featured.length) % featured.length;
      setActiveId(featured[nextIdx].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [featured, activeId]);

  const fetchComponentCode = useCallback(
    async (comp: FactoryComponent) => {
      const cacheKey = `${comp.folderName}-TS-TW`;
      if (sourceCache[cacheKey]) return sourceCache[cacheKey];
      const res = await fetch(`/r/${cacheKey}.json`);
      if (!res.ok) throw new Error('Source unavailable');
      const data = (await res.json()) as { files?: { content: string }[] };
      const merged = (data.files ?? []).map((f) => f.content).join('\n\n');
      setSourceCache((prev) => ({ ...prev, [cacheKey]: merged }));
      return merged;
    },
    [sourceCache],
  );

  const flashCopied = (key: string) => {
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1600);
  };

  const activePromptText = useMemo(() => {
    if (!active) return '';
    if (active.kind === 'component') {
      return buildComponentPrompt(active.data, { concise: true, variant: 'TS-TW' });
    }
    return buildTemplatePrompt(active.data, { concise: true });
  }, [active]);

  const activeCliCmd = useMemo(() => {
    if (!active) return '';
    if (active.kind === 'component') {
      return `npx shadcn@latest add ${SITE_URL}/r/${active.data.folderName}-TS-TW.json`;
    }
    return `npx giget@latest gh:siiyad/pixel-kit-factory/registry/templates/${active.data.slug} my-app`;
  }, [active]);

  const handleCopyPrompt = async () => {
    if (!active) return;
    try {
      const text =
        active.kind === 'component'
          ? buildComponentPrompt(active.data, { variant: 'TS-TW' })
          : buildTemplatePrompt(active.data);
      await navigator.clipboard.writeText(text);
      flashCopied('prompt');
    } catch {
      // clipboard unavailable
    }
  };

  const handleCopyCode = async () => {
    if (!active) return;
    try {
      if (active.kind === 'component') {
        const code = await fetchComponentCode(active.data);
        await navigator.clipboard.writeText(code);
      } else {
        const merged = active.data.sections
          .map((s) => `// --- ${s.name}.tsx ---\n${s.code}`)
          .join('\n\n');
        await navigator.clipboard.writeText(merged);
      }
      flashCopied('code');
    } catch {
      // clipboard unavailable
    }
  };

  const handleCopyCli = async () => {
    if (!activeCliCmd) return;
    try {
      await navigator.clipboard.writeText(activeCliCmd);
      flashCopied('cli');
    } catch {
      // ignore
    }
  };

  const handleDownloadZip = async () => {
    if (!active || zipBusy) return;
    setZipBusy(true);
    setZipError('');
    try {
      if (active.kind === 'component') {
        await downloadComponentZip(active.data, 'TS-TW');
      } else {
        await downloadTemplateZip(active.data);
      }
      flashCopied('zip');
    } catch (err) {
      setZipError(err instanceof Error ? err.message : 'ZIP build failed.');
    } finally {
      setZipBusy(false);
    }
  };

  const LiveComponent =
    active?.kind === 'component'
      ? COMPONENT_LIVE_MAP[active.data.slug] || COMPONENT_DEMO_MAP[active.data.slug]
      : undefined;

  const numericProps =
    active?.kind === 'component'
      ? active.data.propsSchema.filter((p) => p.type === 'number').slice(0, 3)
      : [];

  return (
    <main
      className="relative h-dvh w-full overflow-hidden"
      style={{ backgroundColor: 'var(--canvas)' }}
    >
      {/* ===== FULL-BLEED CENTER STAGE (SINGLE ACTIVE LIVE ENGINE) ===== */}
      <div className="absolute inset-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={active ? active.id : 'fallback'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full"
          >
            {active?.kind === 'component' && LiveComponent ? (
              <div className="pk-stage-slot h-full w-full">
                <StageErrorBoundary fallback={<OpticalFallbackCanvas theme={theme} />}>
                  <LiveComponent {...propValues} />
                </StageErrorBoundary>
              </div>
            ) : active?.kind === 'template' ? (
              <div className="flex h-full w-full items-center justify-center pt-20 pb-36 md:pt-20 md:pb-24">
                <div
                  className="h-full w-[min(92vw,1220px)] overflow-hidden rounded-[22px]"
                  style={{
                    border: '1px solid var(--rim-strong)',
                    boxShadow: 'var(--shadow-glass)',
                    background: 'var(--canvas-elevated)',
                  }}
                >
                  <iframe
                    src={active.data.previewHref}
                    title={`${active.data.displayName} live stage`}
                    className="h-full w-full border-0"
                  />
                </div>
              </div>
            ) : (
              <OpticalFallbackCanvas theme={theme} />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Subtle corner legibility scrims only — keep center canvas crisp and luminous */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-52"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, var(--scrim-edge) 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-28"
          style={{
            background:
              'linear-gradient(0deg, transparent 0%, var(--scrim-edge) 100%)',
            opacity: 0.72,
          }}
          aria-hidden="true"
        />
      </div>

      {/* ===== BOTTOM-LEFT CURVED THUMBNAIL ARC (Desktop) ===== */}
      <nav
        aria-label="Featured stage items"
        className="pointer-events-none fixed bottom-5 left-5 z-30 hidden items-end gap-3 md:flex"
      >
        <div className="pointer-events-auto flex items-end gap-2.5 pb-1">
          {featured.map((item, idx) => {
            const isSelected = active?.id === item.id;
            const offset = getArcOffset(idx, featured.length);
            const preview = item.data.previews[0];
            const isHovered = hoveredArcId === item.id;
            return (
              <div
                key={item.id}
                className="relative"
                style={{
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
                }}
              >
                <AnimatePresence>
                  {isHovered && (
                    <motion.span
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 2 }}
                      transition={{ duration: 0.14 }}
                      className="lg-glass-strong pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {item.data.displayName}
                    </motion.span>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  onMouseEnter={() => setHoveredArcId(item.id)}
                  onMouseLeave={() => setHoveredArcId(null)}
                  onFocus={() => setHoveredArcId(item.id)}
                  onBlur={() => setHoveredArcId(null)}
                  aria-label={`Preview ${item.data.displayName}`}
                  aria-current={isSelected ? 'true' : undefined}
                  className="group relative block h-14 w-20 overflow-hidden rounded-[16px] transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2"
                  style={{
                    background: 'var(--canvas-elevated)',
                    border: isSelected
                      ? '1.5px solid var(--accent)'
                      : '1px solid var(--rim-strong)',
                    boxShadow: isSelected
                      ? '0 0 0 3px var(--accent-soft), var(--shadow-card)'
                      : 'var(--shadow-card)',
                  }}
                >
                  {preview ? (
                    <img
                      src={preview}
                      alt={item.data.displayName}
                      className="h-full w-full object-cover object-top"
                      loading="eager"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center text-[10px] font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {item.data.displayName.slice(0, 6)}
                    </div>
                  )}
                  <span
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                    style={{
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
                    }}
                  />
                </button>
              </div>
            );
          })}
        </div>

        <Link
          href="/library"
          className="lg-pill pointer-events-auto mb-1 inline-flex h-10 items-center gap-1.5 px-4 text-[12.5px] font-medium transition-opacity hover:opacity-85"
          style={{ color: 'var(--text-primary)' }}
        >
          <span>All</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </nav>

      {/* ===== MOBILE TOP THUMBNAIL STRIP (< 768px) ===== */}
      <div className="no-scrollbar fixed inset-x-3 top-[4.25rem] z-30 flex items-center gap-2 overflow-x-auto pb-1 md:hidden">
        {featured.map((item) => {
          const isSelected = active?.id === item.id;
          const preview = item.data.previews[0];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              aria-label={`Preview ${item.data.displayName}`}
              className="relative h-12 w-20 shrink-0 overflow-hidden rounded-[12px]"
              style={{
                background: 'var(--canvas-elevated)',
                border: isSelected
                  ? '1.5px solid var(--accent)'
                  : '1px solid var(--rim-strong)',
              }}
            >
              {preview && (
                <img
                  src={preview}
                  alt={item.data.displayName}
                  className="h-full w-full object-cover object-top"
                />
              )}
            </button>
          );
        })}
        <Link
          href="/library"
          className="lg-pill flex h-12 shrink-0 items-center gap-1 px-4 text-xs font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          All <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* ===== BOTTOM-RIGHT FLOATING STAGE INSPECTOR (Collapsible with I) ===== */}
      {active && (
        <aside
          aria-label="Stage Inspector"
          className="fixed inset-x-3 bottom-3 z-30 md:inset-x-auto md:bottom-5 md:right-5 md:w-[330px]"
        >
          <AnimatePresence mode="wait" initial={false}>
            {!inspectorOpen ? (
              <motion.div
                key="inspector-collapsed"
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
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
                  <ChevronUp className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="inspector-open"
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                className="lg-panel max-h-[60dvh] overflow-y-auto p-4 md:max-h-[calc(100dvh-110px)]"
                style={{ background: 'var(--glass-strong)' }}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h1
                      className="truncate text-[15px] font-semibold tracking-[-0.02em]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {active.data.displayName}
                    </h1>
                    <p
                      className="mt-0.5 text-[12px]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {active.kind === 'component'
                        ? active.data.categoryLabel
                        : `Website · ${active.data.sectionNames.length} sections`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setInspectorOpen(false)}
                    aria-label="Collapse inspector (I)"
                    title="Collapse inspector (I)"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors"
                    style={{
                      background: 'var(--control-bg)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* VIBE MODE */}
                {mode === 'vibe' ? (
                  <div className="mt-4 space-y-3.5">
                    {numericProps.length > 0 && (
                      <div className="space-y-3">
                        {numericProps.map((field) => {
                          const val = Number(propValues[field.name] ?? field.defaultValue);
                          return (
                            <label key={field.name} className="block space-y-1.5">
                              <div className="flex items-center justify-between text-[12px]">
                                <span style={{ color: 'var(--text-secondary)' }}>
                                  {field.label}
                                </span>
                                <span
                                  className="tnum font-mono text-[11px]"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {val.toFixed(field.step && field.step < 1 ? 1 : 0)}
                                </span>
                              </div>
                              <input
                                type="range"
                                className="lg-slider"
                                min={field.min ?? 0}
                                max={field.max ?? 10}
                                step={field.step ?? 0.1}
                                value={val}
                                onChange={(e) =>
                                  setPropValues((prev) => ({
                                    ...prev,
                                    [field.name]: Number(e.target.value),
                                  }))
                                }
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {/* Short AI Prompt Snippet Toggle */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setPromptPreviewOpen((prev) => !prev)}
                        className="flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-[12px] font-medium transition-colors"
                        style={{
                          background: 'var(--control-bg)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <span className="inline-flex items-center gap-2">
                          <FileText className="h-3.5 w-3.5" />
                          AI Prompt snippet
                        </span>
                        {promptPreviewOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      {promptPreviewOpen && (
                        <pre
                          className="mt-2 max-h-28 overflow-auto whitespace-pre-wrap rounded-[12px] p-2.5 font-mono text-[10.5px] leading-relaxed"
                          style={{
                            background: 'var(--code-bg)',
                            color: 'var(--code-ink)',
                            border: '1px solid var(--divider)',
                          }}
                        >
                          {activePromptText}
                        </pre>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyPrompt()}
                        className="lg-btn lg-btn-accent col-span-2"
                      >
                        {copiedKey === 'prompt' ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedKey === 'prompt' ? 'Prompt copied' : 'Copy Prompt'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode()}
                        className="lg-btn"
                      >
                        {copiedKey === 'code' ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Code2 className="h-3.5 w-3.5" />
                        )}
                        {copiedKey === 'code' ? 'Copied' : 'Copy Code'}
                      </button>
                      <button
                        type="button"
                        disabled={zipBusy}
                        onClick={() => void handleDownloadZip()}
                        className="lg-btn disabled:opacity-60"
                      >
                        {copiedKey === 'zip' ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        {zipBusy ? 'Packing…' : copiedKey === 'zip' ? 'Saved' : 'Download ZIP'}
                      </button>
                    </div>

                    {zipError && (
                      <p className="text-[11px] text-rose-400" role="alert">
                        {zipError}
                      </p>
                    )}

                    <Link
                      href={active.data.href}
                      className="flex items-center justify-center gap-1.5 pt-1 text-[12px] font-medium transition-opacity hover:opacity-80"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <span>Open Workbench</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : (
                  /* DEV MODE */
                  <div className="mt-4 space-y-3.5">
                    {active.kind === 'component' && active.data.propsSchema.length > 0 && (
                      <div className="space-y-2.5">
                        {active.data.propsSchema.map((field) => {
                          const current = propValues[field.name] ?? field.defaultValue;
                          if (field.type === 'number') {
                            return (
                              <label key={field.name} className="block space-y-1">
                                <div className="flex items-center justify-between text-[11.5px]">
                                  <span style={{ color: 'var(--text-secondary)' }}>
                                    {field.label}
                                  </span>
                                  <span
                                    className="tnum font-mono text-[11px]"
                                    style={{ color: 'var(--text-primary)' }}
                                  >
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
                              <label
                                key={field.name}
                                className="flex items-center justify-between gap-2 text-[11.5px]"
                              >
                                <span style={{ color: 'var(--text-secondary)' }}>
                                  {field.label}
                                </span>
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
                                  <code
                                    className="font-mono text-[10.5px]"
                                    style={{ color: 'var(--text-primary)' }}
                                  >
                                    {String(current)}
                                  </code>
                                </span>
                              </label>
                            );
                          }
                          if (field.type === 'boolean') {
                            return (
                              <label
                                key={field.name}
                                className="flex cursor-pointer items-center justify-between text-[11.5px]"
                              >
                                <span style={{ color: 'var(--text-secondary)' }}>
                                  {field.label}
                                </span>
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

                    {/* Quick Copy CLI Pill */}
                    <button
                      type="button"
                      onClick={() => void handleCopyCli()}
                      className="flex w-full items-center gap-2 rounded-[14px] px-3 py-2 text-left font-mono text-[10.5px] transition-colors"
                      style={{
                        background: 'var(--code-bg)',
                        color: 'var(--code-ink)',
                        border: '1px solid var(--divider)',
                      }}
                    >
                      <Terminal
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--accent)' }}
                      />
                      <span className="truncate flex-1">{activeCliCmd}</span>
                      {copiedKey === 'cli' ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 shrink-0 opacity-70" />
                      )}
                    </button>

                    <Link href={active.data.href} className="lg-btn lg-btn-primary w-full">
                      <span>Open Workbench</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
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
