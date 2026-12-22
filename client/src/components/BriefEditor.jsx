import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Check,
  CheckCircle2,
  FileEdit,
  Eye,
  AlertCircle,
  Lock,
  Quote,
  FileText,
  MessageSquareQuote,
  ListChecks,
} from 'lucide-react';
import { formatBriefForCopy, copyTextToClipboard } from '../utils/briefFormatter';
import { STATUS_META, STATUS_ORDER } from '../utils/statusConfig';

export default function BriefEditor({
  analysis,
  onUpdateSummary,
  onUpdateRequirement,
  onUpdateQuestion,
  onToggleDeliverable,
  onUpdateDeliverableTitle,
}) {
  const [viewMode, setViewMode] = useState('edit'); // 'edit' | 'preview'
  const [copyState, setCopyState] = useState('idle'); // 'idle' | 'copied' | 'error'
  const [copyError, setCopyError] = useState('');
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const formattedBrief = useMemo(() => formatBriefForCopy(analysis), [analysis]);

  const requirements = Array.isArray(analysis.requirements) ? analysis.requirements : [];
  const questions = Array.isArray(analysis.clientQuestions) ? analysis.clientQuestions : [];
  const deliverables = Array.isArray(analysis.deliverables) ? analysis.deliverables : [];

  const confirmedCount = requirements.filter((r) => r.status === 'CONFIRMED').length;
  const unclearCount = requirements.filter((r) => r.status === 'UNCLEAR').length;
  const missingCount = requirements.filter((r) => r.status === 'MISSING').length;
  const completedDeliverables = deliverables.filter((d) => d.done).length;
  const remainingDeliverables = deliverables.length - completedDeliverables;

  const handleCopy = async () => {
    setCopyError('');
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }

    try {
      await copyTextToClipboard(formattedBrief);
      setCopyState('copied');
      copyTimerRef.current = setTimeout(() => {
        setCopyState('idle');
        copyTimerRef.current = null;
      }, 3000);
    } catch (err) {
      setCopyState('error');
      setCopyError(
        err?.message || 'Unable to copy brief. Please select and copy from the Preview tab.'
      );
    }
  };

  return (
    <section
      id="final-brief-editor"
      aria-labelledby="brief-editor-heading"
      className="scroll-mt-24 rounded-2xl border border-navy-200/80 bg-white shadow-sm ring-1 ring-navy-900/5"
    >
      {/* Header Banner */}
      <div className="flex flex-col gap-4 rounded-t-2xl border-b border-slate-200 bg-navy-900 px-5 py-5 text-white sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-teal-400/40 bg-teal-500/15 px-2.5 py-0.5 text-xs font-semibold text-teal-300">
            Step 3 of 3
          </span>
          <h2 id="brief-editor-heading" className="text-xl font-bold tracking-tight">
            Editable Project Brief
          </h2>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            Edit summary, requirements, questions, and deliverables below — then copy the latest structured brief.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-3 text-sm font-semibold shadow-sm transition focus:outline-none focus:ring-2 focus:ring-teal-300 focus:ring-offset-2 focus:ring-offset-navy-900 sm:w-auto ${
            copyState === 'copied'
              ? 'bg-emerald-600 text-white hover:bg-emerald-600'
              : 'bg-teal-400 text-navy-950 hover:bg-teal-300'
          }`}
        >
          {copyState === 'copied' ? (
            <>
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Copied Brief!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Copy Brief</span>
            </>
          )}
        </button>
      </div>

      {/* Mode Switcher + Snapshot */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div
          className="inline-flex w-fit shrink-0 rounded-lg border border-slate-200 bg-white p-1"
          role="tablist"
          aria-label="Brief editor view mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'edit'}
            onClick={() => setViewMode('edit')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-500 ${
              viewMode === 'edit'
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
            }`}
          >
            <FileEdit className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Edit Brief
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'preview'}
            onClick={() => setViewMode('preview')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-500 ${
              viewMode === 'preview'
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
            }`}
          >
            <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Preview</span>
            <span className="hidden sm:inline">Copy Output Preview</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums">
          <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-teal-800">
            {confirmedCount} Confirmed
          </span>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-amber-800">
            {unclearCount} Unclear
          </span>
          <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-rose-800">
            {missingCount} Missing
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-navy-800">
            {completedDeliverables} done · {remainingDeliverables} left
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {copyState === 'copied' && (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
            <span>
              Final brief copied to clipboard with your latest summary, requirement edits, original evidence, questions, and checklist states.
            </span>
          </div>
        )}

        {copyError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{copyError}</span>
          </div>
        )}

        {viewMode === 'edit' ? (
          <div className="space-y-7">
            {/* 1. Project Summary */}
            <div>
              <label
                htmlFor="brief-summary-textarea"
                className="mb-1.5 flex items-center gap-2 text-sm font-bold text-navy-900"
              >
                <FileText className="h-4 w-4 text-teal-600" aria-hidden="true" />
                Project Summary
              </label>
              <textarea
                id="brief-summary-textarea"
                rows={4}
                value={analysis.summary}
                onChange={(event) => onUpdateSummary(event.target.value)}
                placeholder="Write a concise summary of the client project scope, goals, and key constraints..."
                className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-200 sm:text-[15px]"
              />
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                All edits sync live across the page and Copy Brief output. Original client request, evidence quotes, and requirement statuses stay locked.
              </p>
            </div>

            {/* Read-only Original Client Request Reference */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Original Client Request
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Read-only
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {analysis.originalRequest?.trim() || 'No original request recorded.'}
              </p>
            </div>

            {/* 2 & 3. Requirements Editor (Titles & Explanations; status & evidence locked) */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <h3 className="text-sm font-bold text-navy-900">
                  Requirements ({requirements.length})
                </h3>
                <span className="text-xs text-slate-500">
                  Edit titles and explanations · Status &amp; evidence locked
                </span>
              </div>

              {requirements.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                  No requirements available to edit.
                </div>
              ) : (
                <div className="space-y-5">
                  {STATUS_ORDER.map((statusKey) => {
                    const group = requirements.filter((r) => r.status === statusKey);
                    if (group.length === 0) return null;
                    const meta = STATUS_META[statusKey];

                    return (
                      <div key={statusKey} className="space-y-3">
                        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                          <span
                            className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                            aria-hidden="true"
                          />
                          {meta.heading} ({group.length})
                        </p>

                        <div className="space-y-3">
                          {group.map((req) => {
                            const hasEvidence = Boolean(req.evidence && req.evidence.trim());
                            return (
                              <div
                                key={req.id}
                                className={`rounded-xl border border-slate-200 border-l-4 ${meta.cardBorderClass} bg-slate-50/50 p-4`}
                              >
                                <div className="mb-3 flex flex-wrap items-center gap-2">
                                  <span className="rounded-md bg-navy-900 px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
                                    {req.id}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                                  >
                                    <Lock className="h-3 w-3" aria-hidden="true" />
                                    {req.status}
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                  <div>
                                    <label
                                      htmlFor={`editor-req-title-${req.id}`}
                                      className="mb-1 block text-xs font-semibold text-slate-600"
                                    >
                                      Title
                                    </label>
                                    <input
                                      id={`editor-req-title-${req.id}`}
                                      type="text"
                                      value={req.title}
                                      onChange={(event) =>
                                        onUpdateRequirement(req.id, { title: event.target.value })
                                      }
                                      placeholder="Requirement title"
                                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-navy-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-200"
                                    />
                                  </div>

                                  <div>
                                    <label
                                      htmlFor={`editor-req-reason-${req.id}`}
                                      className="mb-1 block text-xs font-semibold text-slate-600"
                                    >
                                      Explanation
                                    </label>
                                    <textarea
                                      id={`editor-req-reason-${req.id}`}
                                      rows={2}
                                      value={req.reason}
                                      onChange={(event) =>
                                        onUpdateRequirement(req.id, { reason: event.target.value })
                                      }
                                      placeholder="Requirement explanation"
                                      className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-200"
                                    />
                                  </div>
                                </div>

                                <div className={`mt-3 rounded-lg border px-3 py-2 ${meta.evidenceBgClass}`}>
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                                    <Quote className="h-3 w-3" aria-hidden="true" />
                                    Original Evidence (Read-only)
                                  </span>
                                  <p className="mt-0.5 text-xs italic text-slate-700">
                                    {hasEvidence
                                      ? `“${req.evidence.trim()}”`
                                      : 'No supporting evidence found in the original client request.'}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. Client Clarification Questions Editor */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
                  <MessageSquareQuote className="h-4 w-4 text-teal-600" aria-hidden="true" />
                  Client Clarification Questions ({questions.length})
                </h3>
              </div>

              {questions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                  No clarification questions available to edit.
                </div>
              ) : (
                <div className="space-y-3">
                  {questions.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                    >
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <label
                          htmlFor={`editor-question-${q.id}`}
                          className="rounded-md bg-navy-100 px-2 py-0.5 text-xs font-bold tabular-nums text-navy-800"
                        >
                          {q.id}
                        </label>
                        {Array.isArray(q.relatedRequirementIds) &&
                          q.relatedRequirementIds.length > 0 && (
                            <span className="text-[11px] font-medium text-slate-500">
                              Related: {q.relatedRequirementIds.join(', ')}
                            </span>
                          )}
                      </div>
                      <textarea
                        id={`editor-question-${q.id}`}
                        rows={2}
                        value={q.question}
                        onChange={(event) => onUpdateQuestion(q.id, event.target.value)}
                        placeholder="Clarification question for the client"
                        className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-200"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 5. Deliverables Editor (Titles + live completion checkboxes) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
                  <ListChecks className="h-4 w-4 text-teal-600" aria-hidden="true" />
                  Deliverables ({deliverables.length})
                </h3>
                <span className="text-xs font-medium tabular-nums text-slate-500">
                  {completedDeliverables} completed · {remainingDeliverables} remaining
                </span>
              </div>

              {deliverables.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                  No deliverables available to edit.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {deliverables.map((d) => (
                    <div
                      key={d.id}
                      className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:gap-3 ${
                        d.done
                          ? 'border-teal-200 bg-teal-50/50'
                          : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          id={`editor-deliverable-check-${d.id}`}
                          type="checkbox"
                          checked={Boolean(d.done)}
                          onChange={() => onToggleDeliverable(d.id)}
                          aria-label={`Mark deliverable ${d.id} as ${d.done ? 'pending' : 'completed'}`}
                          className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-teal-600 focus:ring-2 focus:ring-teal-500"
                        />
                        <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-navy-900">
                          {d.id}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <label htmlFor={`editor-deliverable-title-${d.id}`} className="sr-only">
                          Deliverable {d.id} title
                        </label>
                        <input
                          id={`editor-deliverable-title-${d.id}`}
                          type="text"
                          value={d.title}
                          onChange={(event) => onUpdateDeliverableTitle(d.id, event.target.value)}
                          placeholder="Deliverable title"
                          className={`w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-200 ${
                            d.done ? 'text-slate-500 line-through' : 'font-medium text-slate-900'
                          }`}
                        />
                      </div>

                      <span
                        className={`self-start rounded-full border px-2 py-0.5 text-[11px] font-semibold sm:self-auto ${
                          d.done
                            ? 'border-teal-200 bg-teal-50 text-teal-800'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {d.done ? 'Completed' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Exact text copied by “Copy Brief”
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                {formattedBrief.length} characters
              </span>
            </div>
            <pre className="max-h-[520px] overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-100 sm:text-[13px]">
              {formattedBrief}
            </pre>
          </div>
        )}
      </div>
    </section>
  );
}
