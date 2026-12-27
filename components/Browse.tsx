'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Input, InputClear, InputGroup } from '@ui-sdk/react/input';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control';
import { CATEGORIES, FACTORY_COMPONENTS, type CategorySlug } from '@/src/generated/catalog';
import ART from './art';

const CATS = [{ slug: 'all', label: 'All' }, ...CATEGORIES];
const SORTS = [
  { value: 'default', label: 'Curated' },
  { value: 'az', label: 'A–Z' },
];

export default function Browse({ initialCategory = 'all' }: { initialCategory?: string }) {
  const [cat, setCat] = useState(initialCategory);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('default');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      const field = document.getElementById('component-search');
      if (!field) return;
      e.preventDefault();
      field.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const counts = useMemo<Record<string, number>>(() => {
    const out: Record<string, number> = { all: FACTORY_COMPONENTS.length };
    for (const c of CATEGORIES) {
      out[c.slug] = FACTORY_COMPONENTS.filter((item) => item.category === c.slug).length;
    }
    return out;
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = FACTORY_COMPONENTS.filter((c) => {
      const matchCat = cat === 'all' || c.category === cat;
      const matchQuery =
        !q ||
        c.displayName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
    return sort === 'az' ? [...list].sort((a, b) => a.displayName.localeCompare(b.displayName)) : list;
  }, [cat, query, sort]);

  const catLabel = CATS.find((c) => c.slug === cat)?.label ?? 'All';
  const catBlurb = CATEGORIES.find((c) => c.slug === cat)?.blurb;
  const q = query.trim();
  const filtered = cat !== 'all' || Boolean(q);
  const total = FACTORY_COMPONENTS.length;
  const reset = () => {
    setQuery('');
    setCat('all');
  };

  return (
    <main className="browse">
      <div className="container">
        <header className="browse-head">
          <div className="browse-head-main">
            <p className="eyebrow">Verified factory library</p>
            <h1>{cat === 'all' ? 'Components' : catLabel}</h1>
            <p className="section-sub">
              {catBlurb ??
                'Copy-paste animated React components synced from pixel-kit-factory. Open any specimen to tune live props, copy 4-variant source, or install via CLI.'}
            </p>
          </div>
          <dl className="browse-facts">
            <div>
              <dt>Components</dt>
              <dd>{total}</dd>
            </div>
            <div>
              <dt>Categories</dt>
              <dd>{CATEGORIES.length}</dd>
            </div>
            <div>
              <dt>License</dt>
              <dd>MIT</dd>
            </div>
          </dl>
        </header>

        <div className="browse-toolbar">
          <SegmentedControl
            aria-label="Sort"
            className="tabs"
            value={sort}
            onValueChange={(next) => setSort(next ?? 'default')}
          >
            <SegmentedControlIndicator />
            {SORTS.map((s) => (
              <SegmentedControlItem key={s.value} value={s.value}>
                {s.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>

          <span className="browse-count" aria-live="polite">
            {filtered
              ? `${visible.length} of ${total}`
              : `${total} ${total === 1 ? 'component' : 'components'}`}
          </span>
          <span className="browse-active">
            {cat === 'all' ? 'All categories' : catLabel}
            {q ? ` · “${q}”` : ''}
            {filtered && (
              <button type="button" onClick={reset} aria-label="Clear search and filters">
                Clear
              </button>
            )}
          </span>

          <InputGroup className="search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="6" />
              <path d="M16 16l4 4" />
            </svg>
            <Input
              id="component-search"
              type="search"
              aria-label="Search components"
              placeholder="Search components…"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onValueChange={setQuery}
            />
            <kbd className="kbd" aria-hidden="true">
              /
            </kbd>
            <InputClear aria-label="Clear search">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </InputClear>
          </InputGroup>
        </div>

        <div className="browse-chips">
          <SegmentedControl
            aria-label="Filter by category"
            value={cat}
            onValueChange={(next) => setCat(next ?? 'all')}
          >
            {CATS.map(({ slug, label }) => (
              <SegmentedControlItem
                key={slug}
                value={slug}
                aria-label={`${label}, ${counts[slug]} components`}
              >
                {label}
                <span className="chip-count" aria-hidden="true">
                  {counts[slug]}
                </span>
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>

        {visible.length > 0 && (
          <div className="c-grid">
            {visible.map((c, i) => (
              <article
                className="c-card"
                key={`${c.category}/${c.slug}`}
                style={{ '--h': (i * 37) % 360 } as CSSProperties}
              >
                <div className="c-tile">
                  {c.previews[0] ? (
                    <img
                      src={c.previews[0]}
                      alt={`${c.displayName} verified preview`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    ART[c.category as CategorySlug]
                  )}
                </div>
                <Link
                  className="c-hit"
                  href={c.href}
                  aria-label={`${c.displayName} — ${c.categoryLabel}`}
                />
                <div className="c-foot" aria-hidden="true">
                  <b>{c.displayName}</b>
                  <span className="c-cat">{c.categoryLabel}</span>
                  <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M4 12L12 4M6 4h6v6" />
                  </svg>
                </div>
              </article>
            ))}
          </div>
        )}

        {visible.length === 0 && (
          <div className="browse-empty">
            <span className="empty-plate-dot" aria-hidden="true" />
            <p className="empty-title">
              {q
                ? `Nothing matches “${q}”`
                : `No components published in ${catLabel} yet.`}
            </p>
            <p className="empty-sub">
              {q
                ? 'Try a shorter search term or reset to browse all synced items.'
                : 'Approved releases from pixel-kit-factory appear here automatically.'}
            </p>
            <button type="button" onClick={reset}>
              {q ? 'Clear filters' : 'Show all components'}
            </button>
          </div>
        )}

        <footer className="browse-foot">
          <span>{total} {total === 1 ? 'component' : 'components'} · MIT</span>
          <Link href="/docs/mcp">Connect via MCP ↗</Link>
        </footer>
      </div>
    </main>
  );
}
