'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Search, X } from 'lucide-react';
import SearchPalette from './SearchPalette';
import { THEME_OPTIONS, useWorkspace } from './WorkspaceProvider';

const NAV_LINKS = [
  { href: '/library', label: 'Library' },
  { href: '/docs', label: 'Docs' },
  { href: '/docs/mcp', label: 'MCP' },
] as const;

function PixelKitMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="9" height="9" rx="2.75" fill="currentColor" />
      <rect x="13" y="2" width="9" height="9" rx="2.75" fill="currentColor" fillOpacity="0.52" />
      <rect x="2" y="13" width="9" height="9" rx="2.75" fill="currentColor" fillOpacity="0.52" />
      <circle cx="17.5" cy="17.5" r="4.25" fill="var(--accent)" />
    </svg>
  );
}

export default function HudChrome() {
  const pathname = usePathname();
  const { theme, setTheme, mode, setMode, paletteOpen, setPaletteOpen } = useWorkspace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
    setThemeMenuOpen(false);
    setPaletteOpen(false);
  }, [pathname, setPaletteOpen]);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!(e.target as Element)?.closest('[data-theme-picker]')) {
        setThemeMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setThemeMenuOpen(false);
    };
    document.addEventListener('click', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [themeMenuOpen]);

  // Hide site chrome inside full-viewport template preview iframes
  if (pathname?.startsWith('/preview/')) return null;

  const isActive = (href: string) => {
    if (href === '/library') {
      return (
        pathname === '/library' ||
        pathname === '/components' ||
        pathname === '/templates' ||
        Boolean(pathname?.startsWith('/templates/'))
      );
    }
    if (href === '/docs') {
      return (
        pathname === '/docs' ||
        (Boolean(pathname?.startsWith('/docs/')) && !pathname?.startsWith('/docs/mcp'))
      );
    }
    return pathname === href || pathname === '/mcp';
  };

  const activeThemeOption = THEME_OPTIONS.find((o) => o.id === theme) ?? THEME_OPTIONS[0];

  return (
    <>
      {/* ===== DESKTOP FOUR-CORNER DETACHED GLASS PILLS (>= 768px) ===== */}
      <header className="pointer-events-none fixed inset-x-0 top-5 z-50 hidden items-center justify-between px-5 md:flex">
        {/* Top-Left Detached Pill: Mark + Wordmark + Exactly 3 Links */}
        <nav
          aria-label="Primary"
          className="lg-pill pointer-events-auto flex h-11 items-center gap-1 px-2"
        >
          <Link
            href="/"
            className="flex items-center gap-2 rounded-full px-2.5 py-1.5 text-[13px] font-semibold tracking-[-0.02em] transition-opacity hover:opacity-85"
            style={{ color: 'var(--text-primary)' }}
          >
            <PixelKitMark />
            <span>Pixel-Kit</span>
          </Link>

          <span
            className="mx-1 h-4 w-px"
            style={{ background: 'var(--divider)' }}
            aria-hidden="true"
          />

          <div className="flex items-center gap-0.5">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="relative rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors"
                  style={{
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="hud-nav-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'var(--control-bg-active)' }}
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Top-Right Detached Pill: Search + Vibe|Dev + Subtle Theme Dot */}
        <div className="lg-pill pointer-events-auto flex h-11 items-center gap-1.5 px-2">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open search palette"
            className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] transition-colors"
            style={{
              background: 'var(--control-bg)',
              color: 'var(--text-secondary)',
            }}
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Search</span>
            <kbd
              className="rounded px-1 py-0.5 font-mono text-[10px]"
              style={{
                background: 'var(--control-bg)',
                color: 'var(--text-muted)',
              }}
            >
              ⌘K
            </kbd>
          </button>

          <div
            role="group"
            aria-label="Workspace mode"
            className="relative flex h-8 items-center rounded-full p-0.5"
            style={{ background: 'var(--control-bg)' }}
          >
            {(['vibe', 'dev'] as const).map((item) => {
              const selected = mode === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setMode(item)}
                  className="relative h-7 rounded-full px-3 text-[12px] font-medium capitalize transition-colors"
                  style={{
                    color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {selected && (
                    <motion.span
                      layoutId="hud-mode-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: 'var(--control-bg-active)',
                        boxShadow: 'inset 0 1px 0 var(--specular-top)',
                      }}
                    />
                  )}
                  <span className="relative z-10">{item}</span>
                </button>
              );
            })}
          </div>

          <div className="relative" data-theme-picker>
            <button
              type="button"
              onClick={() => setThemeMenuOpen((prev) => !prev)}
              aria-label={`Switch theme (current: ${activeThemeOption.label})`}
              aria-expanded={themeMenuOpen}
              className="flex h-8 w-8 items-center justify-center rounded-full transition-colors"
              style={{ background: 'var(--control-bg)' }}
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{
                  backgroundColor: activeThemeOption.dot,
                  boxShadow: '0 0 0 2px var(--rim-strong)',
                }}
              />
            </button>

            <AnimatePresence>
              {themeMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                  className="lg-glass-strong absolute right-0 top-11 w-48 rounded-[18px] p-1.5"
                >
                  {THEME_OPTIONS.map((opt) => {
                    const selected = opt.id === theme;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setTheme(opt.id);
                          setThemeMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors"
                        style={{
                          background: selected ? 'var(--control-bg-active)' : 'transparent',
                          color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                        }}
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: opt.dot,
                            boxShadow: selected ? '0 0 0 2px var(--rim-strong)' : 'none',
                          }}
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* ===== MOBILE SINGLE FLOATING CAPSULE (< 768px) ===== */}
      <header className="pointer-events-none fixed inset-x-3 top-3 z-50 md:hidden">
        <div className="lg-pill pointer-events-auto flex h-12 items-center justify-between px-3">
          <Link
            href="/"
            className="flex items-center gap-2 text-[13.5px] font-semibold tracking-[-0.02em]"
            style={{ color: 'var(--text-primary)' }}
          >
            <PixelKitMark />
            <span>Pixel-Kit</span>
          </Link>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search"
              className="flex h-8 w-8 items-center justify-center rounded-full"
              style={{ background: 'var(--control-bg)', color: 'var(--text-secondary)' }}
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="flex h-8 w-8 items-center justify-center rounded-full"
              style={{ background: 'var(--control-bg)', color: 'var(--text-primary)' }}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="lg-glass-strong pointer-events-auto mt-2 space-y-3 rounded-[24px] p-4"
            >
              <nav aria-label="Mobile" className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="rounded-[12px] px-3 py-2.5 text-sm font-medium"
                    style={{
                      background: isActive(link.href) ? 'var(--control-bg-active)' : 'transparent',
                      color: isActive(link.href) ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <div
                className="flex items-center justify-between pt-3"
                style={{ borderTop: '1px solid var(--divider)' }}
              >
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Mode
                </span>
                <div
                  className="flex items-center rounded-full p-0.5"
                  style={{ background: 'var(--control-bg)' }}
                >
                  {(['vibe', 'dev'] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setMode(item)}
                      className="rounded-full px-3 py-1 text-xs font-medium capitalize"
                      style={{
                        background: mode === item ? 'var(--control-bg-active)' : 'transparent',
                        color: mode === item ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="flex items-center justify-between pt-3"
                style={{ borderTop: '1px solid var(--divider)' }}
              >
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Theme
                </span>
                <div className="flex items-center gap-2">
                  {THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-label={opt.label}
                      onClick={() => setTheme(opt.id)}
                      className="h-6 w-6 rounded-full"
                      style={{
                        backgroundColor: opt.dot,
                        boxShadow:
                          opt.id === theme
                            ? '0 0 0 2px var(--canvas), 0 0 0 4px var(--accent)'
                            : '0 0 0 1px var(--rim-strong)',
                      }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <SearchPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
