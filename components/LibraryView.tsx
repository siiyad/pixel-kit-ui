'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check, Code2, Copy, Download, X } from 'lucide-react';
import {
  FACTORY_COMPONENTS,
  FACTORY_TEMPLATES,
  type FactoryComponent,
  type FactoryTemplate,
} from '@/src/generated/catalog';
import { COMPONENT_LIVE_MAP } from '@/src/generated/component-demos';
import { buildComponentPrompt, buildTemplatePrompt } from '@/lib/codeCustomizer';
import { downloadComponentZip, downloadTemplateZip } from '@/lib/zipBuilder';
import OpticalFallbackCanvas from './OpticalFallbackCanvas';
import { useWorkspace } from './WorkspaceProvider';

export type LibraryFilter =
  | 'all'
  | 'websites'
  | 'shaders'
  | 'motion'
  | 'text'
  | 'ui'
  | 'micro';

const FILTERS: { id: LibraryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'websites', label: 'Websites' },
  { id: 'shaders', label: 'Shaders' },
  { id: 'motion', label: 'Motion' },
  { id: 'text', label: 'Text' },
  { id: 'ui', label: 'UI' },
  { id: 'micro', label: 'Micro' },
];

type LibraryEntry =
  | { kind: 'component'; id: string; filter: LibraryFilter; data: FactoryComponent }
  | { kind: 'template'; id: string; filter: 'websites'; data: FactoryTemplate };

class CardBoundary extends Component<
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

function mapCategoryToFilter(category: string): LibraryFilter {
  switch (category) {
    case 'backgrounds':
      return 'shaders';
    case 'animations':
      return 'motion';
    case 'text-animations':
      return 'text';
    case 'micro':
      return 'micro';
    default:
      return 'ui';
  }
}

export default function LibraryView({
  initialFilter = 'all',
}: {
  initialFilter?: LibraryFilter;
}) {
  const router = useRouter();
  const { theme } = useWorkspace();

  const [filter, setFilter] = useState<LibraryFilter>(initialFilter);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [liveId, setLiveId] = useState<string | null>(null);
  const [focusedIdx, setFocusedIdx] = useState<number>(0);
  const [keyboardNavActive, setKeyboardNavActive] = useState(false);
  const [quickLook, setQuickLook] = useState<LibraryEntry | null>(null);
  const [copiedId, setCopiedId] = useState('');
  const [zipBusyId, setZipBusyId] = useState('');

  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  const allEntries = useMemo<LibraryEntry[]>(() => {
    const tpls: LibraryEntry[] = FACTORY_TEMPLATES.map((t) => ({
      kind: 'template',
      id: `tpl:${t.slug}`,
      filter: 'websites',
      data: t,
    }));
    const comps: LibraryEntry[] = FACTORY_COMPONENTS.map((c) => ({
      kind: 'component',
      id: `comp:${c.slug}`,
      filter: mapCategoryToFilter(c.category),
      data: c,
    }));
    return [...comps, ...tpls];
  }, []);

  const visible = useMemo(() => {
    if (filter === 'all') return allEntries;
    return allEntries.filter((e) => e.filter === filter);
  }, [allEntries, filter]);

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearHoverTimer();
  }, [clearHoverTimer]);

  const handleCardEnter = (id: string) => {
    clearHoverTimer();
    setHoveredId(id);
    // 120ms hover-intent delay before mounting single active live preview
    hoverTimerRef.current = setTimeout(() => {
      setLiveId(id);
    }, 120);
  };

  const handleCardLeave = (id: string) => {
    clearHoverTimer();
    setHoveredId((prev) => (prev === id ? null : prev));
    // Unmount live WebGL/iframe immediately on mouse leave
    setLiveId((prev) => (prev === id ? null : prev));
  };

  const handleCardMove = (e: ReactMouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mx', `${x}px`);
    e.currentTarget.style.setProperty('--my', `${y}px`);
  };

  // Arrow keys focus cards, Space opens Quick Look, Enter opens Workbench
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) {
        return;
      }

      if (quickLook) {
        if (e.key === 'Escape' || e.key === ' ') {
          e.preventDefault();
          setQuickLook(null);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          router.push(quickLook.data.href);
        }
        return;
      }

      if (!visible.length) return;

      if (
        e.key === 'ArrowRight' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowUp'
      ) {
        e.preventDefault();
        const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
        const next = (focusedIdx + delta + visible.length) % visible.length;
        setFocusedIdx(next);
        setKeyboardNavActive(true);
        cardRefs.current[next]?.focus();
      } else if (e.key === ' ') {
        e.preventDefault();
        const entry = visible[focusedIdx];
        if (entry) setQuickLook(entry);
      } else if (e.key === 'Enter' && document.activeElement?.getAttribute('data-library-card') === 'true') {
        e.preventDefault();
        const entry = visible[focusedIdx];
        if (entry) router.push(entry.data.href);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, focusedIdx, quickLook, router]);

  const copyPrompt = async (entry: LibraryEntry) => {
    try {
      const text =
        entry.kind === 'component'
          ? buildComponentPrompt(entry.data, { variant: 'TS-TW' })
          : buildTemplatePrompt(entry.data);
      await navigator.clipboard.writeText(text);
      setCopiedId(`prompt:${entry.id}`);
      setTimeout(() => setCopiedId(''), 1500);
    } catch {
      // ignore
    }
  };

  const copyCode = async (entry: LibraryEntry) => {
    try {
      if (entry.kind === 'component') {
        const res = await fetch(`/r/${entry.data.folderName}-TS-TW.json`);
        if (!res.ok) return;
        const data = (await res.json()) as { files?: { content: string }[] };
        await navigator.clipboard.writeText((data.files ?? []).map((f) => f.content).join('\n\n'));
      } else {
        const merged = entry.data.sections
          .map((s) => `// --- ${s.name}.tsx ---\n${s.code}`)
          .join('\n\n');
        await navigator.clipboard.writeText(merged);
      }
      setCopiedId(`code:${entry.id}`);
      setTimeout(() => setCopiedId(''), 1500);
    } catch {
      // ignore
    }
  };

  const triggerZip = async (entry: LibraryEntry) => {
    if (zipBusyId) return;
    setZipBusyId(entry.id);
    try {
      if (entry.kind === 'component') {
        await downloadComponentZip(entry.data, 'TS-TW');
      } else {
        await downloadTemplateZip(entry.data);
      }
      setCopiedId(`zip:${entry.id}`);
      setTimeout(() => setCopiedId(''), 1500);
    } finally {
      setZipBusyId('');
    }
  };

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[1380px] px-4 pt-24 pb-20 sm:px-6 md:pt-28">
      {/* Segmented Top Filter Bar */}
      <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className="text-3xl font-semibold tracking-[-0.025em] sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Library
          </h1>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Hover to preview live. Press Space for Quick Look or Enter to open the Workbench.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter library"
          className="no-scrollbar lg-pill flex max-w-full items-center gap-0.5 overflow-x-auto p-1"
        >
          {FILTERS.map((f) => {
            const active = f.id === filter;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFilter(f.id);
                  setFocusedIdx(0);
                  setLiveId(null);
                  setHoveredId(null);
                }}
                className="relative shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors"
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="library-filter-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'var(--control-bg-active)',
                      boxShadow: 'inset 0 1px 0 var(--specular-top)',
                    }}
                  />
                )}
                <span className="relative z-10">{f.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Card Grid */}
      {visible.length === 0 ? (
        <div
          className="flex min-h-[300px] flex-col items-center justify-center rounded-[26px] px-6 text-center"
          style={{
            background: 'var(--glass-subtle)',
            border: '1px solid var(--rim)',
          }}
        >
          <p className="text-base font-medium" style={{ color: 'var(--text-primary)' }}>
            No entries in {FILTERS.find((f) => f.id === filter)?.label} yet
          </p>
          <p className="mt-1.5 max-w-sm text-sm" style={{ color: 'var(--text-secondary)' }}>
            Only verified synced components and website templates appear here.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="lg-btn lg-btn-pill mt-5"
          >
            Show all items
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((entry, idx) => {
            const isHovered = hoveredId === entry.id;
            const isLive = liveId === entry.id && !quickLook;
            const preview = entry.data.previews[0];
            const LiveComp =
              entry.kind === 'component' ? COMPONENT_LIVE_MAP[entry.data.slug] : undefined;

            return (
              <article
                key={entry.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                tabIndex={0}
                data-library-card="true"
                onFocus={() => setFocusedIdx(idx)}
                onBlur={() => setKeyboardNavActive(false)}
                onMouseEnter={() => {
                  setKeyboardNavActive(false);
                  handleCardEnter(entry.id);
                }}
                onMouseLeave={() => handleCardLeave(entry.id)}
                onMouseMove={handleCardMove}
                className="lg-card group outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                style={{
                  boxShadow:
                    keyboardNavActive && focusedIdx === idx
                      ? '0 0 0 2px var(--accent), var(--shadow-card)'
                      : undefined,
                }}
              >
                {/* Preview Surface */}
                <div
                  className="relative aspect-[16/10] w-full overflow-hidden"
                  style={{ background: 'var(--canvas)' }}
                >
                  <Link
                    href={entry.data.href}
                    className="block h-full w-full"
                    aria-label={`Open ${entry.data.displayName}`}
                  >
                    {preview ? (
                      <img
                        src={preview}
                        alt={entry.data.displayName}
                        className="h-full w-full object-cover object-top"
                        loading="lazy"
                      />
                    ) : (
                      <OpticalFallbackCanvas theme={theme} />
                    )}

                    {/* Live engine fades in strictly after 120ms hover intent & unmounts on leave */}
                    <AnimatePresence>
                      {isLive && (
                        <motion.div
                          key={`live-${entry.id}`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="pointer-events-none absolute inset-0"
                        >
                          {entry.kind === 'component' && LiveComp ? (
                            <div className="pk-stage-slot h-full w-full">
                              <CardBoundary fallback={null}>
                                <LiveComp />
                              </CardBoundary>
                            </div>
                          ) : entry.kind === 'template' ? (
                            <iframe
                              src={entry.data.previewHref}
                              title={`${entry.data.displayName} hover preview`}
                              className="h-[200%] w-[200%] origin-top-left scale-50 border-0"
                              tabIndex={-1}
                            />
                          ) : null}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Link>

                  {/* Single Floating Bottom Liquid Glass Hover Pill: Open · Prompt · ZIP */}
                  <AnimatePresence>
                    {isHovered && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                        className="lg-glass-strong absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full p-1 text-[12px] font-medium"
                      >
                        <Link
                          href={entry.data.href}
                          className="rounded-full px-3 py-1 transition-colors hover:opacity-80"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          Open
                        </Link>
                        <span
                          className="h-3 w-px"
                          style={{ background: 'var(--divider)' }}
                          aria-hidden="true"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            void copyPrompt(entry);
                          }}
                          className="rounded-full px-3 py-1 transition-colors hover:opacity-80"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {copiedId === `prompt:${entry.id}` ? 'Copied' : 'Prompt'}
                        </button>
                        <span
                          className="h-3 w-px"
                          style={{ background: 'var(--divider)' }}
                          aria-hidden="true"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            void triggerZip(entry);
                          }}
                          className="rounded-full px-3 py-1 transition-colors hover:opacity-80"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {zipBusyId === entry.id
                            ? '…'
                            : copiedId === `zip:${entry.id}`
                              ? 'Saved'
                              : 'ZIP'}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Minimal Card Caption — zero button clutter */}
                <Link
                  href={entry.data.href}
                  className="flex items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0">
                    <h2
                      className="truncate text-[14.5px] font-semibold tracking-[-0.015em]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {entry.data.displayName}
                    </h2>
                    <p
                      className="mt-0.5 truncate text-[12px]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {entry.kind === 'component'
                        ? entry.data.categoryLabel
                        : `Website · ${entry.data.sectionNames.length} sections`}
                    </p>
                  </div>
                  <span
                    className="tnum shrink-0 font-mono text-[11px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {entry.data.bundleKB.toFixed(1)} KB
                  </span>
                </Link>
              </article>
            );
          })}
        </div>
      )}

      {/* ===== macOS QUICK LOOK OVERLAY (Spacebar) ===== */}
      <AnimatePresence>
        {quickLook && (
          <motion.div
            key="quicklook-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-8"
            style={{ background: 'rgba(2, 6, 16, 0.62)' }}
            role="dialog"
            aria-modal="true"
            aria-label={`Quick Look: ${quickLook.data.displayName}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setQuickLook(null);
            }}
          >
            <motion.div
              key="quicklook-panel"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="lg-panel flex w-full max-w-5xl flex-col overflow-hidden"
            >
              <div
                className="flex items-center justify-between gap-3 px-5 py-3.5"
                style={{ borderBottom: '1px solid var(--divider)' }}
              >
                <div className="min-w-0">
                  <h2
                    className="truncate text-[15px] font-semibold tracking-[-0.02em]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {quickLook.data.displayName}
                  </h2>
                  <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                    {quickLook.data.description}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={quickLook.data.href}
                    className="lg-btn lg-btn-pill"
                  >
                    Workbench
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    aria-label="Close Quick Look"
                    onClick={() => setQuickLook(null)}
                    className="flex h-8 w-8 items-center justify-center rounded-full"
                    style={{ background: 'var(--control-bg)', color: 'var(--text-secondary)' }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                className="relative h-[58vh] min-h-[320px] w-full overflow-hidden"
                style={{ background: 'var(--canvas)' }}
              >
                {quickLook.kind === 'component' &&
                COMPONENT_LIVE_MAP[quickLook.data.slug] ? (
                  (() => {
                    const Comp = COMPONENT_LIVE_MAP[quickLook.data.slug];
                    return (
                      <div className="pk-stage-slot h-full w-full">
                        <CardBoundary fallback={<OpticalFallbackCanvas theme={theme} />}>
                          <Comp />
                        </CardBoundary>
                      </div>
                    );
                  })()
                ) : quickLook.kind === 'template' ? (
                  <iframe
                    src={quickLook.data.previewHref}
                    title={`${quickLook.data.displayName} Quick Look`}
                    className="h-full w-full border-0"
                  />
                ) : (
                  <OpticalFallbackCanvas theme={theme} />
                )}
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
                style={{ borderTop: '1px solid var(--divider)' }}
              >
                <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Space / Esc close · Enter open
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copyPrompt(quickLook)}
                    className="lg-btn lg-btn-accent lg-btn-pill"
                  >
                    {copiedId === `prompt:${quickLook.id}` ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === `prompt:${quickLook.id}` ? 'Prompt copied' : 'Copy Prompt'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyCode(quickLook)}
                    className="lg-btn lg-btn-pill"
                  >
                    {copiedId === `code:${quickLook.id}` ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Code2 className="h-3.5 w-3.5" />
                    )}
                    {copiedId === `code:${quickLook.id}` ? 'Copied' : 'Copy Code'}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(zipBusyId)}
                    onClick={() => void triggerZip(quickLook)}
                    className="lg-btn lg-btn-pill disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {zipBusyId === quickLook.id ? 'Packing…' : 'Download ZIP'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
