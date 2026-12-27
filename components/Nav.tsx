'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import SearchPalette from './SearchPalette';

const LINKS: { href: string; label: string; tag?: string }[] = [
  { href: '/components', label: 'Components' },
  { href: '/templates', label: 'Templates' },
  { href: '/docs', label: 'Docs' },
  { href: '/docs/mcp', label: 'MCP', tag: 'AI' },
];

const FACTORY_REPO = 'https://github.com/siiyad/pixel-kit-factory';

const PixelMark = () => (
  <svg className="mark" viewBox="0 0 22 22" aria-hidden="true">
    <rect className="px-a" x="0" y="0" width="10" height="10" rx="1.5" />
    <rect className="px-a" x="12" y="0" width="10" height="10" rx="1.5" />
    <rect className="px-a" x="0" y="12" width="10" height="10" rx="1.5" />
    <rect className="px-b" x="12" y="12" width="10" height="10" rx="1.5" />
  </svg>
);

export default function Nav() {
  const pathname = usePathname();
  const [light, setLight] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    setLight(document.documentElement.dataset.theme === 'light');
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setPaletteOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest('#nav-menu, #menu-toggle')) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [menuOpen]);

  // Hide site navigation inside full-viewport template preview iframes
  if (pathname?.startsWith('/preview/')) return null;

  const toggleTheme = () => {
    const next = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('pk-theme', next);
    } catch {
      // ignore storage errors
    }
    setLight(!light);
  };

  const isActive = (href: string) => {
    if (href === '/docs') {
      return pathname === '/docs' || (Boolean(pathname?.startsWith('/docs/')) && !pathname?.startsWith('/docs/mcp'));
    }
    return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
  };

  return (
    <>
      <header className="nav-wrap">
        <nav className="nav" aria-label="Main">
          <Link className="brand" href="/">
            <PixelMark />
            <span>Pixel Kit</span>
          </Link>
          <ul className="nav-links">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={isActive(link.href) ? 'is-active' : undefined}
                >
                  {link.label}
                  {link.tag ? <span className="tag">{link.tag}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
          <div className="nav-right">
            <button
              className="nav-search-btn"
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search components and templates"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="6" />
                <path d="M16 16l4 4" />
              </svg>
              <span>Search…</span>
              <kbd>⌘K</kbd>
            </button>
            <button
              className="icon-btn menu-btn"
              id="menu-toggle"
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="nav-menu"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(!menuOpen);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <button
              className="icon-btn"
              type="button"
              onClick={toggleTheme}
              aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              <svg className="sun" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
              <svg className="moon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z" />
              </svg>
            </button>
            <a
              className="icon-btn star"
              href={FACTORY_REPO}
              target="_blank"
              rel="noreferrer"
              aria-label="Pixel Kit Factory on GitHub"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  stroke="none"
                  d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.35 4.68-4.58 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"
                />
              </svg>
            </a>
          </div>
        </nav>
        {menuOpen ? (
          <div className="nav-menu" id="nav-menu">
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
                {link.tag ? <span className="tag">{link.tag}</span> : null}
              </Link>
            ))}
          </div>
        ) : null}
      </header>
      <SearchPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
