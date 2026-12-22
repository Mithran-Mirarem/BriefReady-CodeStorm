import React from 'react';
import { FileCheck2, RotateCcw } from 'lucide-react';

export default function Navbar({ hasResults, onReset, onJumpToBrief }) {
  return (
    <header className="sticky top-0 z-30 border-b border-navy-800/80 bg-navy-900 text-white shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 ring-1 ring-teal-400/40"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 text-teal-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <path d="m9 15 2 2 4-4" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold tracking-tight text-white">
                Brief<span className="text-teal-400">Ready</span>
              </span>
              <span className="hidden rounded-full border border-teal-400/30 bg-teal-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-300 sm:inline-block">
                Project Briefs
              </span>
            </div>
            <p className="hidden text-xs text-slate-300 sm:block">
              Convert vague client requests into evidence-backed briefs
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Primary actions">
          {hasResults && (
            <>
              <button
                type="button"
                onClick={onJumpToBrief}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-teal-400/40 bg-teal-600/90 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-offset-2 focus:ring-offset-navy-900 sm:px-3.5 sm:text-sm"
              >
                <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Final Brief</span>
              </button>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/20 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-offset-2 focus:ring-offset-navy-900 sm:px-3 sm:text-sm"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">New Request</span>
                <span className="sm:hidden">Reset</span>
              </button>
            </>
          )}
          {!hasResults && (
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-slate-200">
              Evidence-linked analysis
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
