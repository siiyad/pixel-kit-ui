'use client';

import { useEffect, useRef } from 'react';
import type { WorkspaceTheme } from './WorkspaceProvider';

export default function OpticalFallbackCanvas({
  theme = 'midnight-sapphire',
  className = '',
}: {
  theme?: WorkspaceTheme;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let width = 1;
    let height = 1;
    let pointerX = 0.5;
    let pointerY = 0.45;
    let targetX = 0.5;
    let targetY = 0.45;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const palette =
      theme === 'glacier-mist'
        ? { bg: '#F2F5F8', a: 'rgba(13, 148, 136, 0.22)', b: 'rgba(15, 23, 42, 0.06)', ring: 'rgba(13, 148, 136, 0.14)' }
        : theme === 'obsidian-mono'
          ? { bg: '#08080A', a: 'rgba(228, 228, 231, 0.12)', b: 'rgba(161, 161, 170, 0.06)', ring: 'rgba(244, 244, 245, 0.08)' }
          : { bg: '#060913', a: 'rgba(59, 130, 246, 0.26)', b: 'rgba(56, 189, 248, 0.12)', ring: 'rgba(147, 197, 253, 0.12)' };

    const draw = (t: number) => {
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, width, height);

      pointerX += (targetX - pointerX) * 0.06;
      pointerY += (targetY - pointerY) * 0.06;

      const cx = width * (0.45 + (pointerX - 0.5) * 0.18);
      const cy = height * (0.48 + (pointerY - 0.5) * 0.18);

      const g1 = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.58);
      g1.addColorStop(0, palette.a);
      g1.addColorStop(0.5, palette.b);
      g1.addColorStop(1, 'transparent');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const base = Math.min(width, height) * 0.11;
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        ctx.beginPath();
        const rBase = base * (i * 0.85);
        for (let step = 0; step <= 96; step++) {
          const ang = (step / 96) * Math.PI * 2;
          const wobble = 1 + Math.sin(ang * 3 + t * 0.45 + i * 0.5) * 0.08 + Math.cos(ang * 2 - t * 0.3) * 0.06;
          const px = cx + Math.cos(ang) * rBase * wobble;
          const py = cy + Math.sin(ang) * rBase * wobble * 0.72;
          if (step === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = palette.ring;
        ctx.stroke();
      }
    };

    const start = performance.now();
    const tick = (now: number) => {
      draw((now - start) * 0.001);
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = (e.clientX - rect.left) / rect.width;
      targetY = (e.clientY - rect.top) / rect.height;
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(0);
    });
    ro.observe(canvas);
    window.addEventListener('pointermove', onMove, { passive: true });
    resize();

    if (reduced) draw(0);
    else raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className={`block h-full w-full ${className}`} aria-hidden="true" />;
}
