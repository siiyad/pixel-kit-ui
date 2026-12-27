'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';

interface Step2PixelDiff {
  variancePercent?: number;
  t100ToT900DiffPercent?: number;
  t900ToHoverDiffPercent?: number;
  desktopOverflowPx?: number;
  mobileOverflowPx?: number;
}

interface VerificationMeta {
  step1StaticPass?: boolean;
  step2PlaywrightPass?: boolean;
  step2PixelDiff?: Step2PixelDiff;
  step3VisionScore?: number;
  step3Subscores?: {
    visualCraft?: number;
    motionInteractivity?: number;
    typographyContrast?: number;
    responsivenessLayout?: number;
  };
  repairPasses?: number;
}

interface QueueItem {
  pullNumber: number;
  nodeId: string;
  title: string;
  branch: string;
  draft: boolean;
  htmlUrl: string;
  createdAt: string;
  displayName: string;
  type: string;
  category: string;
  slug: string;
  license: string;
  origin: string;
  sourceUrl: string | null;
  bundleKB: number | null;
  dependencies: string[];
  screenshots: string[];
  verification: VerificationMeta | null;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

export default function SuperAdminDrawer() {
  const [open, setOpen] = useState(false);
  const [authState, setAuthState] = useState<'unknown' | 'unauthenticated' | 'authenticated'>('unknown');
  const [passcode, setPasscode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueError, setQueueError] = useState('');
  const [checkedAt, setCheckedAt] = useState('');
  const [actionBusy, setActionBusy] = useState<Record<number, 'approve' | 'reject' | undefined>>({});
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadQueue = useCallback(async () => {
    setQueueLoading(true);
    setQueueError('');
    try {
      const res = await fetch('/api/admin/queue', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthState('unauthenticated');
        setQueue([]);
        return;
      }
      const data = (await res.json()) as { queue?: QueueItem[]; checkedAt?: string; error?: string };
      if (!res.ok) {
        setQueueError(data.error || `Failed to load queue (HTTP ${res.status}).`);
        return;
      }
      setQueue(Array.isArray(data.queue) ? data.queue : []);
      setCheckedAt(data.checkedAt || '');
      setAuthState('authenticated');
    } catch {
      setQueueError('Network error while contacting admin API.');
    } finally {
      setQueueLoading(false);
    }
  }, []);

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth', { cache: 'no-store' });
      if (!res.ok) {
        setAuthState('unauthenticated');
        return;
      }
      const data = (await res.json()) as { authenticated?: boolean };
      if (data.authenticated) {
        setAuthState('authenticated');
        void loadQueue();
      } else {
        setAuthState('unauthenticated');
      }
    } catch {
      setAuthState('unauthenticated');
    }
  }, [loadQueue]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (lightboxUrl) {
          setLightboxUrl(null);
          return;
        }
        setOpen(false);
        return;
      }
      if (!event.ctrlKey || !event.shiftKey || event.altKey || event.metaKey) return;
      if (event.key.toLowerCase() !== 'a') return;
      if (isEditableElement(event.target)) return;
      event.preventDefault();
      setOpen((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxUrl]);

  useEffect(() => {
    if (!open) return;
    setNotice(null);
    if (authState === 'unknown') {
      void checkSession();
    } else if (authState === 'authenticated') {
      void loadQueue();
    }
  }, [open, authState, checkSession, loadQueue]);

  useEffect(() => {
    if (open && authState === 'unauthenticated') {
      const timer = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [open, authState]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || authBusy) return;
    setAuthBusy(true);
    setAuthError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        setPasscode('');
        return;
      }
      setPasscode('');
      setAuthState('authenticated');
      await loadQueue();
    } catch {
      setAuthError('Unable to reach authentication endpoint.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } finally {
      setAuthState('unauthenticated');
      setQueue([]);
      setNotice(null);
      setPasscode('');
    }
  };

  const handleApprove = async (item: QueueItem) => {
    setActionBusy((prev) => ({ ...prev, [item.pullNumber]: 'approve' }));
    setNotice(null);
    try {
      const res = await fetch('/api/admin/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pullNumber: item.pullNumber,
          nodeId: item.nodeId,
          branch: item.branch,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        deployTriggered?: boolean;
      };
      if (res.status === 401) {
        setAuthState('unauthenticated');
        return;
      }
      if (!res.ok) {
        setNotice({ kind: 'err', text: data.error || `Approve failed for PR #${item.pullNumber}.` });
        return;
      }
      setQueue((prev) => prev.filter((q) => q.pullNumber !== item.pullNumber));
      setNotice({
        kind: 'ok',
        text: data.deployTriggered
          ? `Merged PR #${item.pullNumber} and triggered Cloudflare Pages rebuild.`
          : `Merged PR #${item.pullNumber} into main.`,
      });
    } catch {
      setNotice({ kind: 'err', text: `Network error approving PR #${item.pullNumber}.` });
    } finally {
      setActionBusy((prev) => ({ ...prev, [item.pullNumber]: undefined }));
    }
  };

  const handleReject = async (item: QueueItem) => {
    setActionBusy((prev) => ({ ...prev, [item.pullNumber]: 'reject' }));
    setNotice(null);
    try {
      const res = await fetch('/api/admin/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pullNumber: item.pullNumber,
          branch: item.branch,
          reason: reasons[item.pullNumber] || '',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.status === 401) {
        setAuthState('unauthenticated');
        return;
      }
      if (!res.ok) {
        setNotice({ kind: 'err', text: data.error || `Reject failed for PR #${item.pullNumber}.` });
        return;
      }
      setQueue((prev) => prev.filter((q) => q.pullNumber !== item.pullNumber));
      setNotice({ kind: 'ok', text: `Closed PR #${item.pullNumber} and removed branch.` });
    } catch {
      setNotice({ kind: 'err', text: `Network error rejecting PR #${item.pullNumber}.` });
    } finally {
      setActionBusy((prev) => ({ ...prev, [item.pullNumber]: undefined }));
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Super Admin Review Drawer"
    >
      <div
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#f6f3ec]/15 bg-[#0e0d0c]/95 text-[#f6f3ec] shadow-2xl backdrop-blur-xl">
        <header className="flex items-center justify-between gap-3 border-b border-[#f6f3ec]/12 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#f6f3ec]/18 bg-[#f6f3ec]/5 text-[#ff6a42]">
              {authState === 'authenticated' ? <ShieldCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight">Admin Console</p>
              <p className="font-mono text-[10px] text-[#a6a198]">Ctrl + Shift + A</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {authState === 'authenticated' && (
              <>
                <button
                  type="button"
                  onClick={() => void loadQueue()}
                  disabled={queueLoading}
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#f6f3ec]/15 text-[#a6a198] transition-colors hover:border-[#f6f3ec]/35 hover:text-[#f6f3ec] disabled:opacity-50"
                  aria-label="Refresh queue"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${queueLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex h-8 items-center gap-1.5 rounded border border-[#f6f3ec]/15 px-2.5 font-mono text-[11px] text-[#a6a198] transition-colors hover:border-[#f6f3ec]/35 hover:text-[#f6f3ec]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Lock
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#f6f3ec]/15 text-[#a6a198] transition-colors hover:border-[#f6f3ec]/35 hover:text-[#f6f3ec]"
              aria-label="Close drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {authState === 'unknown' ? (
            <div className="flex h-48 items-center justify-center gap-2 font-mono text-xs text-[#a6a198]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking session…
            </div>
          ) : authState === 'unauthenticated' ? (
            <form onSubmit={(e) => void handleLogin(e)} className="mx-auto mt-16 max-w-sm space-y-4">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold tracking-tight">Unlock review queue</h2>
                <p className="text-xs leading-relaxed text-[#a6a198]">
                  Enter the admin passphrase to inspect pending factory pull requests.
                </p>
              </div>
              <div className="space-y-2">
                <label htmlFor="pk-admin-passcode" className="block font-mono text-[11px] text-[#a6a198]">
                  Passphrase
                </label>
                <input
                  ref={inputRef}
                  id="pk-admin-passcode"
                  type="password"
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded border border-[#f6f3ec]/20 bg-[#171614] px-3 py-2.5 font-mono text-sm text-[#f6f3ec] placeholder:text-[#7b766d] focus:border-[#ff4d1f] focus:outline-none"
                />
              </div>
              {authError && (
                <p role="alert" className="rounded border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authBusy || !passcode.trim()}
                className="inline-flex w-full items-center justify-center gap-2 rounded bg-[#f6f3ec] px-4 py-2.5 text-sm font-semibold text-[#121110] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {authBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
                {authBusy ? 'Verifying…' : 'Unlock'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {notice && (
                <div
                  role="status"
                  className={`rounded border px-3 py-2.5 text-xs ${
                    notice.kind === 'ok'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/35 bg-red-500/10 text-red-200'
                  }`}
                >
                  {notice.text}
                </div>
              )}

              {queueError && (
                <div role="alert" className="rounded border border-red-500/35 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
                  {queueError}
                </div>
              )}

              <div className="flex items-center justify-between font-mono text-[11px] text-[#a6a198]">
                <span>{queue.length} pending PR{queue.length === 1 ? '' : 's'}</span>
                {checkedAt && <span>Updated {new Date(checkedAt).toLocaleTimeString()}</span>}
              </div>

              {queueLoading && queue.length === 0 ? (
                <div className="flex h-40 items-center justify-center gap-2 font-mono text-xs text-[#a6a198]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading Draft PRs…
                </div>
              ) : queue.length === 0 ? (
                <div className="rounded border border-dashed border-[#f6f3ec]/20 bg-[#151412]/70 px-5 py-10 text-center">
                  <p className="text-sm font-medium text-[#f6f3ec]">Queue is clear</p>
                  <p className="mt-1 text-xs text-[#a6a198]">
                    No open bot pull requests are waiting for review.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {queue.map((item) => {
                    const busy = actionBusy[item.pullNumber];
                    const v = item.verification;
                    const diff = v?.step2PixelDiff;
                    return (
                      <article
                        key={item.pullNumber}
                        className="space-y-3 rounded border border-[#f6f3ec]/14 bg-[#161513]/90 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded border border-[#f6f3ec]/15 bg-[#f6f3ec]/5 px-1.5 py-0.5 font-mono text-[10px] text-[#a6a198]">
                                {item.type}/{item.category}
                              </span>
                              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                                {item.license} · {item.origin}
                              </span>
                              {item.draft && (
                                <span className="rounded border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                                  Draft
                                </span>
                              )}
                            </div>
                            <h3 className="mt-2 truncate text-sm font-semibold text-[#f6f3ec]">
                              {item.displayName}
                            </h3>
                            <p className="mt-0.5 truncate font-mono text-[10px] text-[#7b766d]">
                              {item.branch}
                              {item.bundleKB !== null ? ` · ${item.bundleKB.toFixed(1)} KB` : ''}
                            </p>
                          </div>

                          <a
                            href={item.htmlUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 rounded border border-[#f6f3ec]/15 px-2 py-1 font-mono text-[11px] text-[#a6a198] transition-colors hover:border-[#f6f3ec]/35 hover:text-[#f6f3ec]"
                          >
                            #{item.pullNumber}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>

                        {v && (
                          <div className="grid grid-cols-3 gap-2 border-y border-[#f6f3ec]/10 py-2.5 font-mono text-[10px]">
                            <div>
                              <span className="block text-[#7b766d]">Step 1 Static</span>
                              <span className={v.step1StaticPass ? 'text-emerald-300' : 'text-red-300'}>
                                {v.step1StaticPass ? 'PASS' : 'FAIL'}
                              </span>
                            </div>
                            <div>
                              <span className="block text-[#7b766d]">Step 2 Runtime</span>
                              <span className={v.step2PlaywrightPass ? 'text-emerald-300' : 'text-red-300'}>
                                {v.step2PlaywrightPass ? 'PASS' : 'FAIL'}
                              </span>
                              {diff?.t100ToT900DiffPercent !== undefined && (
                                <span className="block text-[#a6a198]">
                                  Δ {diff.t100ToT900DiffPercent}%
                                </span>
                              )}
                            </div>
                            <div>
                              <span className="block text-[#7b766d]">Step 3 Vision</span>
                              <span className="text-[#f6f3ec]">
                                {typeof v.step3VisionScore === 'number' ? `${v.step3VisionScore}/10` : 'N/A'}
                              </span>
                            </div>
                          </div>
                        )}

                        {diff && (
                          <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-[#a6a198]">
                            {diff.variancePercent !== undefined && <span>Variance {diff.variancePercent}%</span>}
                            {diff.t900ToHoverDiffPercent !== undefined && <span>Hover Δ {diff.t900ToHoverDiffPercent}%</span>}
                            {diff.desktopOverflowPx !== undefined && <span>Desktop ovf {diff.desktopOverflowPx}px</span>}
                            {diff.mobileOverflowPx !== undefined && <span>Mobile ovf {diff.mobileOverflowPx}px</span>}
                            {typeof v?.repairPasses === 'number' && <span>Repairs {v.repairPasses}</span>}
                          </div>
                        )}

                        {item.dependencies.length > 0 && (
                          <p className="font-mono text-[10px] text-[#a6a198]">
                            Deps: {item.dependencies.join(', ')}
                          </p>
                        )}

                        {item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[10px] text-[#ff6a42] hover:underline"
                          >
                            Source reference <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}

                        {item.screenshots.length > 0 && (
                          <div className="grid grid-cols-3 gap-2">
                            {item.screenshots.map((url) => (
                              <button
                                key={url}
                                type="button"
                                onClick={() => setLightboxUrl(url)}
                                className="group relative aspect-video overflow-hidden rounded border border-[#f6f3ec]/14 bg-[#0b0a09] focus-visible:outline-2 focus-visible:outline-[#ff4d1f]"
                              >
                                <img
                                  src={url}
                                  alt={`${item.displayName} preview`}
                                  className="h-full w-full object-cover transition-opacity group-hover:opacity-85"
                                  loading="lazy"
                                />
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="space-y-2 pt-1">
                          <input
                            type="text"
                            value={reasons[item.pullNumber] || ''}
                            onChange={(e) =>
                              setReasons((prev) => ({ ...prev, [item.pullNumber]: e.target.value }))
                            }
                            placeholder="Optional rejection reason…"
                            aria-label={`Rejection reason for PR #${item.pullNumber}`}
                            className="w-full rounded border border-[#f6f3ec]/14 bg-[#0e0d0c] px-2.5 py-1.5 font-mono text-[11px] text-[#f6f3ec] placeholder:text-[#7b766d] focus:border-[#ff4d1f] focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={Boolean(busy)}
                              onClick={() => void handleApprove(item)}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded bg-[#f6f3ec] px-3 py-2 text-xs font-semibold text-[#121110] transition-colors hover:bg-[#ff4d1f] hover:text-[#121110] disabled:opacity-50"
                            >
                              {busy === 'approve' ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              Approve &amp; Merge
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(busy)}
                              onClick={() => void handleReject(item)}
                              className="inline-flex items-center justify-center gap-1.5 rounded border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                            >
                              {busy === 'reject' ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5" />
                              )}
                              Reject
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 p-6 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <img
            src={lightboxUrl}
            alt="Expanded verification preview"
            className="max-h-[90vh] max-w-[90vw] rounded border border-[#f6f3ec]/20 object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
