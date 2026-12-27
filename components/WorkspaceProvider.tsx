'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { MotionConfig } from 'motion/react';

export type WorkspaceTheme = 'midnight-sapphire' | 'glacier-mist' | 'obsidian-mono';
export type WorkspaceMode = 'vibe' | 'dev';

export const THEME_OPTIONS: { id: WorkspaceTheme; label: string; dot: string }[] = [
  { id: 'midnight-sapphire', label: 'Midnight Sapphire', dot: '#3B82F6' },
  { id: 'glacier-mist', label: 'Glacier Mist', dot: '#0D9488' },
  { id: 'obsidian-mono', label: 'Obsidian Mono', dot: '#E4E4E7' },
];

interface WorkspaceContextValue {
  theme: WorkspaceTheme;
  setTheme: (next: WorkspaceTheme) => void;
  cycleTheme: () => void;
  mode: WorkspaceMode;
  setMode: (next: WorkspaceMode) => void;
  inspectorOpen: boolean;
  setInspectorOpen: (next: boolean) => void;
  toggleInspector: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (next: boolean) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

export default function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<WorkspaceTheme>('midnight-sapphire');
  const [mode, setModeState] = useState<WorkspaceMode>('vibe');
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('pk-theme') as WorkspaceTheme | null;
      if (
        savedTheme === 'midnight-sapphire' ||
        savedTheme === 'glacier-mist' ||
        savedTheme === 'obsidian-mono'
      ) {
        setThemeState(savedTheme);
        document.documentElement.dataset.theme = savedTheme;
      } else {
        document.documentElement.dataset.theme = 'midnight-sapphire';
      }

      const savedMode = localStorage.getItem('pk-mode') as WorkspaceMode | null;
      if (savedMode === 'vibe' || savedMode === 'dev') {
        setModeState(savedMode);
      }
    } catch {
      // ignore storage access issues
    }
  }, []);

  const setTheme = useCallback((next: WorkspaceTheme) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('pk-theme', next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const cycleTheme = useCallback(() => {
    const idx = THEME_OPTIONS.findIndex((o) => o.id === theme);
    const next = THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length].id;
    setTheme(next);
  }, [theme, setTheme]);

  const setMode = useCallback((next: WorkspaceMode) => {
    setModeState(next);
    try {
      localStorage.setItem('pk-mode', next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleInspector = useCallback(() => {
    setInspectorOpen((prev) => !prev);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K / Cmd+K opens Spotlight palette
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      // I toggles floating Stage Inspector (ignored in text inputs or with modifiers)
      if (
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === 'i' &&
        !isEditable(e.target)
      ) {
        e.preventDefault();
        setInspectorOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      theme,
      setTheme,
      cycleTheme,
      mode,
      setMode,
      inspectorOpen,
      setInspectorOpen,
      toggleInspector,
      paletteOpen,
      setPaletteOpen,
    }),
    [theme, setTheme, cycleTheme, mode, setMode, inspectorOpen, toggleInspector, paletteOpen],
  );

  return (
    <MotionConfig reducedMotion="user">
      <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
    </MotionConfig>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
