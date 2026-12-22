import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  AlertTriangle,
  Quote,
  Pencil,
  Check,
  Lock,
} from 'lucide-react';
import { STATUS_META } from '../utils/statusConfig';

const STATUS_ICONS = {
  CONFIRMED: CheckCircle2,
  UNCLEAR: HelpCircle,
  MISSING: AlertTriangle,
};

export default function RequirementCard({ requirement, onUpdate }) {
  const [isEditing, setIsEditing] = useState(false);
  const meta = STATUS_META[requirement.status] || STATUS_META.UNCLEAR;
  const StatusIcon = STATUS_ICONS[requirement.status] || HelpCircle;
  const hasEvidence = Boolean(requirement.evidence && requirement.evidence.trim());

  const handleTitleChange = (event) => {
    onUpdate(requirement.id, { title: event.target.value });
  };

  const handleReasonChange = (event) => {
    onUpdate(requirement.id, { reason: event.target.value });
  };

  return (
    <article
      className={`rounded-xl border border-slate-200 border-l-4 ${meta.cardBorderClass} bg-white p-4 shadow-xs transition hover:shadow-sm sm:p-5`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-navy-900 px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
            {requirement.id}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
          >
            <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {requirement.status}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsEditing((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-teal-500 ${
            isEditing
              ? 'border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
          }`}
          aria-expanded={isEditing}
        >
          {isEditing ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Done
            </>
          ) : (
            <>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </>
          )}
        </button>
      </div>

      {/* Title & Explanation (editable without altering AI status classification) */}
      <div className="mt-3 space-y-3">
        {isEditing ? (
          <>
            <div>
              <label
                htmlFor={`req-title-${requirement.id}`}
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Requirement Title
              </label>
              <input
                id={`req-title-${requirement.id}`}
                type="text"
                value={requirement.title}
                onChange={handleTitleChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-navy-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-200"
                placeholder="Enter requirement title"
              />
            </div>

            <div>
              <label
                htmlFor={`req-reason-${requirement.id}`}
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Explanation
              </label>
              <textarea
                id={`req-reason-${requirement.id}`}
                rows={3}
                value={requirement.reason}
                onChange={handleReasonChange}
                className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-700 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-200"
                placeholder="Explain why this requirement is classified this way"
              />
            </div>

            <p className="text-[11px] text-slate-500">
              Edits update your brief text only. Classification status (
              <span className="font-semibold">{requirement.status}</span>) and original evidence remain locked.
            </p>
          </>
        ) : (
          <>
            <h4 className="text-base font-semibold leading-snug text-navy-900">
              {requirement.title?.trim() || 'Untitled requirement'}
            </h4>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Explanation
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-700">
                {requirement.reason?.trim() || 'No explanation provided.'}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Original client evidence (read-only & unmistakably preserved) */}
      <div className={`mt-4 rounded-lg border px-3.5 py-2.5 ${meta.evidenceBgClass}`}>
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            <Quote className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Original Client Evidence
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Read-only
          </span>
        </div>
        {hasEvidence ? (
          <blockquote className="text-sm italic leading-relaxed text-slate-800">
            “{requirement.evidence.trim()}”
          </blockquote>
        ) : (
          <p className="text-xs italic text-slate-500">
            No supporting evidence found in the original client request.
          </p>
        )}
      </div>
    </article>
  );
}
