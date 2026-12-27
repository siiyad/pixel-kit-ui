'use client';

import { Component, useMemo, useState, type ReactNode } from 'react';
import { COMPONENT_DEMO_MAP, COMPONENT_LIVE_MAP } from '@/src/generated/component-demos';
import type { PropSchemaItem } from '@/src/generated/catalog';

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

interface ComponentLiveStageProps {
  slug: string;
  displayName: string;
  propsSchema: PropSchemaItem[];
  fallbackPreview?: string;
  bare?: boolean;
  bleed?: boolean;
}

export default function ComponentLiveStage({
  slug,
  displayName,
  propsSchema,
  fallbackPreview,
  bare = false,
  bleed = false,
}: ComponentLiveStageProps) {
  const defaults = useMemo(() => {
    const out: Record<string, string | number | boolean> = {};
    for (const item of propsSchema) {
      out[item.name] = item.defaultValue;
    }
    return out;
  }, [propsSchema]);

  const [values, setValues] = useState<Record<string, string | number | boolean>>(defaults);
  const [rev, setRev] = useState(0);

  const Target = bleed
    ? COMPONENT_LIVE_MAP[slug] || COMPONENT_DEMO_MAP[slug]
    : COMPONENT_DEMO_MAP[slug] || COMPONENT_LIVE_MAP[slug];

  const fallback = fallbackPreview ? (
    <img src={fallbackPreview} alt={`${displayName} preview`} className="h-full w-full object-cover" />
  ) : (
    <div className="flex h-full min-h-[260px] items-center justify-center bg-[#060010] px-6 text-center text-sm text-[#a6a198]">
      {displayName} preview unavailable
    </div>
  );

  if (!Target) {
    return <div className="relative h-full w-full overflow-hidden bg-[#060010]">{fallback}</div>;
  }

  return (
    <div className="flex h-full flex-col">
      <div
        className={`relative w-full overflow-hidden bg-[#060010] ${
          bare ? 'h-full min-h-0 flex-1' : 'h-[440px] sm:h-[520px]'
        }`}
      >
        <StageErrorBoundary fallback={fallback}>
          <div className="pk-demo-slot h-full w-full" key={rev}>
            <Target {...values} />
          </div>
        </StageErrorBoundary>
      </div>

      {!bare && propsSchema.length > 0 && (
        <div className="rb-controls">
          <div className="rb-controls-head">
            <span>Live Props</span>
            <button
              type="button"
              onClick={() => {
                setValues(defaults);
                setRev((r) => r + 1);
              }}
            >
              Reset
            </button>
          </div>
          <div className="rb-controls-grid">
            {propsSchema.map((field) => {
              const current = values[field.name] ?? field.defaultValue;
              return (
                <label className="rb-control" key={field.name}>
                  <span className="rb-control-name">{field.label || field.name}</span>
                  {field.type === 'boolean' ? (
                    <input
                      type="checkbox"
                      checked={Boolean(current)}
                      onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.checked }))}
                    />
                  ) : field.type === 'number' ? (
                    <span className="rb-control-range">
                      <input
                        type="range"
                        min={field.min ?? 0}
                        max={field.max ?? 10}
                        step={field.step ?? 0.1}
                        value={Number(current)}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [field.name]: Number(e.target.value) }))
                        }
                      />
                      <output>{Number(current).toFixed(field.step && field.step < 1 ? 1 : 0)}</output>
                    </span>
                  ) : field.type === 'color' ? (
                    <span className="rb-control-text">
                      <input
                        type="color"
                        value={String(current).slice(0, 7)}
                        onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                      />
                      <input
                        type="text"
                        value={String(current)}
                        spellCheck={false}
                        onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                      />
                    </span>
                  ) : field.type === 'select' && Array.isArray(field.options) ? (
                    <select
                      value={String(current)}
                      onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                      className="rounded border border-[#f6f3ec]/20 bg-[#201e1c] px-2 py-1 font-mono text-[11px] text-[#f6f3ec]"
                    >
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="rb-control-text">
                      <input
                        type="text"
                        value={String(current)}
                        onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                      />
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
