'use client';

import { Component, type ReactNode } from 'react';
import { TEMPLATE_PAGE_MAP } from '@/src/generated/template-pages';

class PreviewBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { dead: boolean }> {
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

export default function TemplatePreviewMount({ slug, displayName }: { slug: string; displayName: string }) {
  const Page = TEMPLATE_PAGE_MAP[slug];

  if (!Page) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060010] px-6 text-center text-sm text-[#a6a198]">
        Preview for {displayName} is unavailable.
      </div>
    );
  }

  return (
    <PreviewBoundary
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#060010] px-6 text-center text-sm text-[#a6a198]">
          Unable to render {displayName} preview.
        </div>
      }
    >
      <Page />
    </PreviewBoundary>
  );
}
