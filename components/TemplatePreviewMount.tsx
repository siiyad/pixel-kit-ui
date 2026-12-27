'use client';

import { Component, useEffect, useState, type ReactNode } from 'react';
import { TEMPLATE_PAGE_MAP } from '@/src/generated/template-pages';

class PreviewBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { dead: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { dead: false };
  }

  static getDerivedStateFromError() {
    return { dead: true };
  }

  render() {
    return this.state.dead ? this.props.fallback : this.props.children;
  }
}

interface BoxRect {
  top: number;
  left: number;
  width: number;
  height: number;
  label: string;
}

const SECTION_LABEL_BY_INDEX = [
  'Navbar',
  'Hero',
  'LogoStrip',
  'BentoFeatures',
  'InteractiveShowcase',
  'Pricing',
  'Footer',
];

function inferSectionLabel(el: HTMLElement, idx: number): string {
  const id = (el.id || '').toLowerCase();
  if (el.tagName === 'HEADER' || id === 'nav' || id === 'navbar') return 'Navbar';
  if (el.tagName === 'FOOTER' || id === 'footer') return 'Footer';
  if (id === 'top' || id === 'hero') return 'Hero';
  if (id === 'specs' || id === 'logos') return 'LogoStrip';
  if (id === 'architecture' || id === 'features' || id === 'bento') return 'BentoFeatures';
  if (id === 'workbench' || id === 'showcase') return 'InteractiveShowcase';
  if (id === 'pricing') return 'Pricing';
  return SECTION_LABEL_BY_INDEX[idx] || el.tagName.toLowerCase();
}

export default function TemplatePreviewMount({
  slug,
  displayName,
}: {
  slug: string;
  displayName: string;
}) {
  const Page = TEMPLATE_PAGE_MAP[slug];
  const [xrayEnabled, setXrayEnabled] = useState(false);
  const [hoverRect, setHoverRect] = useState<BoxRect | null>(null);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'pk-xray-toggle') {
        const next = Boolean(e.data.enabled);
        setXrayEnabled(next);
        if (!next) setHoverRect(null);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!xrayEnabled) return;

    const getSections = (): HTMLElement[] => {
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>('header, main > section, footer'),
      );
      return nodes.filter((el) => el.getBoundingClientRect().height > 20);
    };

    const resolveTarget = (clientX: number, clientY: number): { el: HTMLElement; label: string } | null => {
      const list = getSections();
      for (let i = 0; i < list.length; i++) {
        const el = list[i];
        const r = el.getBoundingClientRect();
        if (clientY >= r.top && clientY <= r.bottom && clientX >= r.left && clientX <= r.right) {
          return { el, label: inferSectionLabel(el, i) };
        }
      }
      return null;
    };

    const onMove = (e: MouseEvent) => {
      const found = resolveTarget(e.clientX, e.clientY);
      if (!found) {
        setHoverRect(null);
        return;
      }
      const r = found.el.getBoundingClientRect();
      setHoverRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
        label: found.label,
      });
    };

    const onClick = (e: MouseEvent) => {
      const found = resolveTarget(e.clientX, e.clientY);
      if (!found) return;
      e.preventDefault();
      e.stopPropagation();
      window.parent?.postMessage(
        { type: 'pk-xray-select', name: found.label },
        window.location.origin,
      );
    };

    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('click', onClick, true);
    };
  }, [xrayEnabled]);

  if (!Page) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060913] px-6 text-center text-sm text-[#9BA6BC]">
        Preview for {displayName} is unavailable.
      </div>
    );
  }

  return (
    <PreviewBoundary
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#060913] px-6 text-center text-sm text-[#9BA6BC]">
          Unable to render {displayName} preview.
        </div>
      }
    >
      <div className="relative">
        <Page />
        {xrayEnabled && hoverRect && (
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              top: hoverRect.top,
              left: hoverRect.left,
              width: hoverRect.width,
              height: hoverRect.height,
              border: '2px solid #3B82F6',
              background: 'rgba(59, 130, 246, 0.08)',
              pointerEvents: 'none',
              zIndex: 9999,
              boxSizing: 'border-box',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: 8,
                left: 8,
                background: 'rgba(14, 19, 32, 0.88)',
                color: '#F4F6FB',
                border: '1px solid rgba(59, 130, 246, 0.6)',
                borderRadius: 9999,
                padding: '3px 10px',
                fontSize: 11,
                fontFamily: 'ui-monospace, monospace',
                fontWeight: 600,
              }}
            >
              {hoverRect.label} — click to inspect
            </span>
          </div>
        )}
      </div>
    </PreviewBoundary>
  );
}
