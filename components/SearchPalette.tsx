'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CATEGORIES,
  FACTORY_COMPONENTS,
  FACTORY_TEMPLATES,
} from '@/src/generated/catalog';

interface SearchPaletteProps {
  open: boolean;
  onClose: () => void;
}

export default function SearchPalette({ open, onClose }: SearchPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 10);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const q = query.trim().toLowerCase();

  const matchedComponents = useMemo(() => {
    if (!q) return FACTORY_COMPONENTS;
    return FACTORY_COMPONENTS.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.categoryLabel.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [q]);

  const matchedTemplates = useMemo(() => {
    if (!q) return FACTORY_TEMPLATES;
    return FACTORY_TEMPLATES.filter(
      (t) =>
        t.displayName.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q)),
    );
  }, [q]);

  const matchedCategories = useMemo(() => {
    if (!q) return CATEGORIES;
    return CATEGORIES.filter(
      (c) =>
        c.label.toLowerCase().includes(q) || c.blurb.toLowerCase().includes(q),
    );
  }, [q]);

  if (!open) return null;

  const hasResults =
    matchedComponents.length > 0 ||
    matchedTemplates.length > 0 ||
    matchedCategories.length > 0;

  return (
    <div
      className="palette-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Search Pixel Kit"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="palette-dialog">
        <div className="palette-input-row">
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="11" cy="11" r="6" />
            <path d="M16 16l4 4" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search components, templates, docs, or MCP…"
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[var(--line)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted-2)] hover:text-[var(--ink)]"
          >
            ESC
          </button>
        </div>

        <div className="palette-list">
          {matchedComponents.length > 0 && (
            <>
              <div className="palette-group-label">Components</div>
              {matchedComponents.map((c) => (
                <Link
                  key={c.slug}
                  href={c.href}
                  className="palette-item"
                  onClick={onClose}
                >
                  <span>
                    <b>{c.displayName}</b>
                    <span className="ml-2 text-xs text-[var(--muted-2)]">
                      {c.categoryLabel}
                    </span>
                  </span>
                  <span className="palette-item-meta">{c.bundleKB.toFixed(1)} KB</span>
                </Link>
              ))}
            </>
          )}

          {matchedTemplates.length > 0 && (
            <>
              <div className="palette-group-label">Templates</div>
              {matchedTemplates.map((t) => (
                <Link
                  key={t.slug}
                  href={t.href}
                  className="palette-item"
                  onClick={onClose}
                >
                  <span>
                    <b>{t.displayName}</b>
                    <span className="ml-2 text-xs text-[var(--muted-2)]">
                      {t.sectionNames.length} sections
                    </span>
                  </span>
                  <span className="palette-item-meta">Template</span>
                </Link>
              ))}
            </>
          )}

          {matchedCategories.length > 0 && (
            <>
              <div className="palette-group-label">Categories</div>
              {matchedCategories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/docs/${cat.slug}`}
                  className="palette-item"
                  onClick={onClose}
                >
                  <span>{cat.label}</span>
                  <span className="palette-item-meta">/docs/{cat.slug}</span>
                </Link>
              ))}
            </>
          )}

          {(!q || 'mcp cursor claude antigravity registry'.includes(q)) && (
            <>
              <div className="palette-group-label">Developer Tools</div>
              <Link href="/docs/mcp" className="palette-item" onClick={onClose}>
                <span>MCP &amp; AI Agent Setup</span>
                <span className="palette-item-meta">/docs/mcp</span>
              </Link>
            </>
          )}

          {!hasResults && (
            <div className="px-4 py-8 text-center text-sm text-[var(--muted-2)]">
              No matches for “{query.trim()}”.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
