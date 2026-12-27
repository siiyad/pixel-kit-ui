'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, X } from 'lucide-react';
import {
  CATEGORIES,
  FACTORY_COMPONENTS,
  FACTORY_TEMPLATES,
} from '@/src/generated/catalog';

interface SearchPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface PaletteEntry {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  meta: string;
  href: string;
}

export default function SearchPalette({ open, onClose }: SearchPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(timer);
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();

    const all: PaletteEntry[] = [
      ...FACTORY_COMPONENTS.map((c) => ({
        id: `comp-${c.slug}`,
        group: 'Components',
        title: c.displayName,
        subtitle: c.categoryLabel,
        meta: `${c.bundleKB.toFixed(1)} KB`,
        href: c.href,
      })),
      ...FACTORY_TEMPLATES.map((t) => ({
        id: `tpl-${t.slug}`,
        group: 'Websites',
        title: t.displayName,
        subtitle: `${t.sectionNames.length} sections`,
        meta: `${t.bundleKB.toFixed(1)} KB`,
        href: t.href,
      })),
      {
        id: 'nav-library',
        group: 'Workspace',
        title: 'Library',
        subtitle: 'Unified catalog of components and websites',
        meta: '/library',
        href: '/library',
      },
      {
        id: 'nav-docs',
        group: 'Workspace',
        title: 'Documentation',
        subtitle: 'Quick start, CLI reference, and shortcuts',
        meta: '/docs',
        href: '/docs',
      },
      {
        id: 'nav-mcp',
        group: 'Workspace',
        title: 'MCP Connect',
        subtitle: 'Antigravity, Cursor, Claude Code, VS Code, Windsurf',
        meta: '/docs/mcp',
        href: '/docs/mcp',
      },
      ...CATEGORIES.map((cat) => ({
        id: `cat-${cat.slug}`,
        group: 'Categories',
        title: cat.label,
        subtitle: cat.blurb,
        meta: `/docs/${cat.slug}`,
        href: `/docs/${cat.slug}`,
      })),
    ];

    if (!q) return all;
    return all.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q),
    );
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (entries.length ? (prev - 1 + entries.length) % entries.length : 0));
      } else if (e.key === 'Enter' && entries[activeIndex]) {
        const target = entries[activeIndex];
        onClose();
        router.push(target.href);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, entries, activeIndex, onClose, router]);

  const grouped = useMemo(() => {
    const map = new Map<string, { item: PaletteEntry; idx: number }[]>();
    entries.forEach((item, idx) => {
      const list = map.get(item.group) ?? [];
      list.push({ item, idx });
      map.set(item.group, list);
    });
    return Array.from(map.entries());
  }, [entries]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="spotlight-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]"
          style={{ background: 'rgba(2, 6, 16, 0.48)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Spotlight Search"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="spotlight-panel"
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="lg-panel w-full max-w-xl overflow-hidden"
          >
            <div
              className="flex items-center gap-3 px-4 py-3.5"
              style={{ borderBottom: '1px solid var(--divider)' }}
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search components, websites, docs, or MCP…"
                autoComplete="off"
                spellCheck={false}
                className="w-full bg-transparent text-sm outline-none placeholder:opacity-70"
                style={{ color: 'var(--text-primary)' }}
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                style={{ color: 'var(--text-secondary)', background: 'var(--control-bg)' }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-[56vh] overflow-y-auto p-2">
              {grouped.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  No results for “{query.trim()}”.
                </div>
              ) : (
                grouped.map(([groupName, groupItems]) => (
                  <div key={groupName} className="mb-2 last:mb-0">
                    <div
                      className="px-3 py-1.5 text-[11px] font-medium"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {groupName}
                    </div>
                    {groupItems.map(({ item, idx }) => {
                      const active = idx === activeIndex;
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={onClose}
                          className="flex items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 text-sm transition-colors"
                          style={{
                            background: active ? 'var(--control-bg-hover)' : 'transparent',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <div className="min-w-0">
                            <span className="font-medium">{item.title}</span>
                            <span
                              className="ml-2 text-xs"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {item.subtitle}
                            </span>
                          </div>
                          <span
                            className="tnum shrink-0 font-mono text-[11px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {item.meta}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div
              className="flex items-center justify-between px-4 py-2 text-[11px]"
              style={{
                borderTop: '1px solid var(--divider)',
                color: 'var(--text-muted)',
              }}
            >
              <span>↑ ↓ navigate · Enter open</span>
              <span className="font-mono">Esc</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
