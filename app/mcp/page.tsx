'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function McpAliasPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/docs/mcp');
  }, [router]);

  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <div className="lg-panel max-w-md p-6 text-center">
        <h1 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
          Redirecting to MCP Connect…
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
          <Link href="/docs/mcp" className="underline underline-offset-4">
            Open /docs/mcp
          </Link>
        </p>
      </div>
    </main>
  );
}
