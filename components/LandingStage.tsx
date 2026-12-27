'use client';

import Link from 'next/link';
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control';
import { COMPONENT_DEMO_MAP, COMPONENT_LIVE_MAP } from '@/src/generated/component-demos';
import type { CategorySlug } from '@/src/generated/catalog';
import ART from './art';

export interface StagePick {
  id: string;
  slug: string;
  name: string;
  category: string;
  categorySlug?: CategorySlug;
  href: string;
  tech: string;
  kind: 'component' | 'template' | 'canvas';
  previewSrc?: string;
  bleed?: boolean;
}

const CornerArrow = () => (
  <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 12L12 4M6 4h6v6" />
  </svg>
);

/** Graceful built-in animated canvas fallback so the stage & hero always feel alive. */
function FallbackContourCanvas({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let t0 = 0;

    const clusters = [
      { x: 0.24, y: 0.56, s: 1.15, rot: 0.18, p: 0 },
      { x: 0.58, y: 0.42, s: 1.05, rot: -0.45, p: 2.1 },
      { x: 0.78, y: 0.68, s: 0.9, rot: 0.85, p: 3.8 },
    ];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawRing = (base: number, phase: number, stroke: string) => {
      ctx.beginPath();
      const steps = 110;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const wob = 1 + Math.sin(a * 3 + phase) * 0.14 + Math.sin(a * 6 - phase * 0.7) * 0.06;
        const r = base * wob;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.62;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = stroke;
      ctx.stroke();
    };

    const paint = (t: number) => {
      ctx.fillStyle = '#0b0a09';
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(w * 0.62, h * 0.4, 8, w * 0.62, h * 0.4, Math.max(w, h) * 0.72);
      glow.addColorStop(0, 'rgba(255, 77, 31, 0.22)');
      glow.addColorStop(0.55, 'rgba(56, 242, 200, 0.08)');
      glow.addColorStop(1, 'rgba(11, 10, 9, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.lineWidth = 1;
      const unit = Math.min(w, h) / 11;
      for (const c of clusters) {
        const phase = c.p + t * 0.34;
        ctx.save();
        ctx.translate(c.x * w, c.y * h);
        ctx.rotate(c.rot);
        for (let k = 1; k <= 7; k++) {
          const alpha = k === 3 ? 0.24 : 0.06 + (k % 2 ? 0.05 : 0.02);
          const color = k === 3 ? `rgba(255, 106, 66, ${alpha})` : `rgba(246, 243, 236, ${alpha})`;
          drawRing(k * unit * c.s * 0.56, phase + k * 0.24, color);
        }
        ctx.restore();
      }
    };

    const loop = (ms: number) => {
      if (!t0) t0 = ms;
      paint((ms - t0) / 1000);
      raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) paint(0);
    });
    ro.observe(canvas);
    resize();
    if (reduced) paint(0);
    else raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className={`block h-full w-full ${className}`} aria-hidden="true" />;
}

class StageErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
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

/** Subtle atmospheric hero backdrop driven by a synced WebGL shader when available, with canvas fallback. */
export function HeroBackdrop({ shaderSlug }: { shaderSlug?: string }) {
  const LiveShader = shaderSlug ? COMPONENT_LIVE_MAP[shaderSlug] : undefined;

  return (
    <div className="hero-backdrop" aria-hidden="true">
      {LiveShader ? (
        <div className="hero-backdrop-inner">
          <StageErrorBoundary fallback={<FallbackContourCanvas />}>
            <LiveShader speed={0.55} intensity={0.75} warp={1.8} interactive={true} />
          </StageErrorBoundary>
        </div>
      ) : (
        <div className="hero-backdrop-inner">
          <FallbackContourCanvas />
        </div>
      )}
      <div className="hero-backdrop-veil" />
    </div>
  );
}

/** Hero stage: one real synced component / template / live fallback canvas at a time. */
export default function LandingStage({ picks }: { picks: StagePick[] }) {
  const safePicks = picks.length
    ? picks
    : [
        {
          id: 'topo-contours',
          slug: 'topo-contours',
          name: 'Topo Contours',
          category: 'Shader Stage',
          href: '/components',
          tech: 'canvas · 60fps',
          kind: 'canvas' as const,
          bleed: true,
        },
      ];

  const [activeId, setActiveId] = useState(safePicks[0].id);
  const active = safePicks.find((p) => p.id === activeId) ?? safePicks[0];

  const LiveComp =
    active.kind === 'component'
      ? active.bleed
        ? COMPONENT_LIVE_MAP[active.slug] || COMPONENT_DEMO_MAP[active.slug]
        : COMPONENT_DEMO_MAP[active.slug] || COMPONENT_LIVE_MAP[active.slug]
      : undefined;

  return (
    <figure className="stage-fig">
      <div className="stage-plate">
        <span className="stage-live">{active.kind === 'template' ? 'Preview' : 'Live'}</span>
        <div className="stage-box" key={active.id}>
          {active.kind === 'component' && LiveComp ? (
            <div className={`rb-live ${active.bleed ? 'rb-live-bleed' : ''} stage-live-mount`}>
              <StageErrorBoundary fallback={<FallbackContourCanvas />}>
                <LiveComp />
              </StageErrorBoundary>
            </div>
          ) : active.kind === 'template' && active.previewSrc ? (
            <div className="stage-template-preview">
              <img src={active.previewSrc} alt={`${active.name} template preview`} className="h-full w-full object-cover object-top" />
            </div>
          ) : active.kind === 'canvas' ? (
            <FallbackContourCanvas />
          ) : (
            <div className="c-tile h-full w-full">
              {active.categorySlug ? ART[active.categorySlug] : <FallbackContourCanvas />}
            </div>
          )}
        </div>
      </div>

      <figcaption className="stage-cap">
        <span className="stage-name">{active.name}</span>
        <span className="stage-meta">
          {active.category} · {active.tech}
        </span>
        <Link className="link-u stage-open" href={active.href}>
          Open <CornerArrow />
        </Link>
      </figcaption>

      {safePicks.length > 1 && (
        <SegmentedControl
          aria-label="Preview a specimen"
          className="tabs stage-tabs"
          value={activeId}
          onValueChange={(next) => next && setActiveId(next)}
        >
          <SegmentedControlIndicator />
          {safePicks.map((p) => (
            <SegmentedControlItem key={p.id} value={p.id}>
              {p.name}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      )}
    </figure>
  );
}
