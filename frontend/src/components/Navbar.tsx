import { useEffect, useState } from 'react';
import { HeartHandshake, ShieldCheck, PauseCircle, Moon, Sun } from 'lucide-react';
import type { AppView } from '../types';

interface NavbarProps {
  view: AppView;
  engineMode?: string;
  isPaused?: boolean;
  onGoHome: () => void;
  onPauseRequest?: () => void;
  onEndSession?: () => void;
  isEnding?: boolean;
}

export function Navbar({
  view,
  engineMode,
  isPaused = false,
  onGoHome,
  onPauseRequest,
  onEndSession,
  isEnding = false,
}: NavbarProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem('margaret_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('margaret_theme', theme);
    } catch {
      // Ignore storage errors.
    }
  }, [theme]);

  const modeLabel =
    engineMode === 'llm_gemini'
      ? 'Gemini AI Mode'
      : engineMode === 'llm_openai'
        ? 'LLM API Mode'
        : engineMode === 'fallback_after_llm_error'
          ? 'Fallback Active'
          : 'Local Rule Engine';

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5DFD3] bg-[#F8F6F1]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#466685] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6F1] rounded-lg"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B2A4A] text-[#F8F6F1] shadow-sm transition-transform group-hover:scale-[1.03]">
            <HeartHandshake className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-base font-semibold tracking-tight text-[#1B2A4A]">
              Margaret AI
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-[0.08em] text-[#5B687D]">
              Care Communication Simulator
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {view === 'simulation' && engineMode && (
            <span
              className="hidden items-center gap-1.5 rounded-full border border-[#CBD8E6] bg-[#EDF2F7] px-3 py-1 text-xs font-medium text-[#35516B] md:inline-flex"
              title="Active conversation engine mode"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {modeLabel}
            </span>
          )}

          {view === 'simulation' && onPauseRequest && !isPaused && (
            <button
              type="button"
              onClick={onPauseRequest}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5D3B3] bg-[#FCF4E4] px-3 py-2 text-xs font-semibold text-[#8C5A13] transition hover:bg-[#F7E8CC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A13]"
            >
              <PauseCircle className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Pause / Support</span>
              <span className="sm:hidden">Pause</span>
            </button>
          )}

          {view === 'simulation' && onEndSession && (
            <button
              type="button"
              onClick={onEndSession}
              disabled={isEnding}
              className="inline-flex items-center rounded-xl bg-[#1B2A4A] px-3.5 py-2 text-xs font-semibold text-[#F8F6F1] shadow-sm transition hover:bg-[#2E426B] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A4A] focus-visible:ring-offset-2"
            >
              {isEnding ? 'Preparing Feedback…' : 'End Session'}
            </button>
          )}

          {view !== 'simulation' && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C5D9CF] bg-[#E9F1ED] px-3 py-1 text-xs font-medium text-[#3D5E50]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Fictional Training Environment</span>
              <span className="sm:hidden">Training</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E3DCD0] bg-white text-[#16243F] transition hover:bg-[#F7F4EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#416180]"
            aria-label={theme === 'light' ? 'Switch to dark twilight theme' : 'Switch to light ivory theme'}
            title={theme === 'light' ? 'Switch to Twilight Dark Theme' : 'Switch to Ivory Light Theme'}
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
