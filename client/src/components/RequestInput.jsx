import React from 'react';
import {
  AlertCircle,
  Loader2,
  Sparkles,
  Trash2,
  RefreshCw,
} from 'lucide-react';

const SAMPLE_PROMPTS = [
  {
    label: 'Bakery website',
    text: 'We run a local bakery called Sweet Crust and need a modern website before Diwali. Customers should browse cakes and pastries, check prices, and place pickup orders. Maybe online payments too, not sure yet. It must look great on phones.',
  },
  {
    label: 'Vague business app',
    text: 'I need an app for my growing business to handle everything better for my team and customers. Something fast, modern, and easy to use. Let me know cost and how soon you can finish.',
  },
  {
    label: 'Portfolio website',
    text: 'Build a personal portfolio website for a product designer with Home, Work (6 case studies with image galleries and outcomes), About, and a Contact form sending emails to me. Use a minimal white and charcoal theme, mobile responsive, SEO metadata, and launch on Vercel within 3 weeks.',
  },
];

export default function RequestInput({
  value,
  onChange,
  onSubmit,
  onClear,
  isLoading,
  validationError,
  apiError,
  hasResults,
}) {
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  const charCount = value.length;

  const handleKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !isLoading) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <section
      aria-labelledby="request-input-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
            Step 1 of 3
          </span>
          <h1
            id="request-input-heading"
            className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl"
          >
            {hasResults ? 'Analyze a Client Request' : 'Turn vague client requests into clear project briefs'}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-base">
            Paste any client email, message, or brief below. BriefReady separates{' '}
            <span className="font-semibold text-teal-700">Confirmed</span>,{' '}
            <span className="font-semibold text-amber-700">Unclear</span>, and{' '}
            <span className="font-semibold text-rose-700">Missing</span> requirements with exact source evidence.
          </p>
        </div>

        <div className="hidden items-center gap-2 text-xs text-slate-500 lg:flex">
          <kbd className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-sans font-medium text-slate-700">
            Ctrl
          </kbd>
          <span>+</span>
          <kbd className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-sans font-medium text-slate-700">
            Enter
          </kbd>
          <span>to analyze</span>
        </div>
      </div>

      {/* Quick example starters (populates input only; still calls real backend API) */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500">Try an example request:</span>
        {SAMPLE_PROMPTS.map((sample) => (
          <button
            key={sample.label}
            type="button"
            disabled={isLoading}
            onClick={() => onChange(sample.text)}
            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-navy-800 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sample.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        noValidate
      >
        <label htmlFor="client-request-textarea" className="sr-only">
          Client project request
        </label>
        <div className="relative">
          <textarea
            id="client-request-textarea"
            name="requestText"
            rows={hasResults ? 4 : 6}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? 'request-validation-error' : 'request-helper-text'}
            placeholder="Paste the client's raw request here — e.g. 'We need a website for our bakery with online ordering, mobile support, and maybe payments before next month...'"
            className={`w-full resize-y rounded-xl border bg-slate-50/70 px-4 py-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-70 sm:text-[15px] ${
              validationError
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                : 'border-slate-300 focus:border-teal-500 focus:ring-teal-200'
            }`}
          />
        </div>

        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div id="request-helper-text" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="tabular-nums">
              {wordCount} {wordCount === 1 ? 'word' : 'words'} · {charCount} characters
            </span>
            {value.length > 0 && !isLoading && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1 font-medium text-slate-500 transition hover:text-rose-700 focus:outline-none focus:underline"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear input
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-navy-700 sm:w-auto"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-teal-400" aria-hidden="true" />
                <span>Analyzing Request…</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-teal-400" aria-hidden="true" />
                <span>Analyze Request</span>
              </>
            )}
          </button>
        </div>

        {validationError && (
          <div
            id="request-validation-error"
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{validationError}</span>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <div>
                <p className="font-semibold text-rose-900">Unable to complete analysis</p>
                <p className="mt-0.5 text-rose-800">{apiError}</p>
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-400 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
