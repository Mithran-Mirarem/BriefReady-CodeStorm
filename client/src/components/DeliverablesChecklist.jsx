import React, { useState } from 'react';
import { ListChecks, Pencil, Check } from 'lucide-react';

export default function DeliverablesChecklist({
  deliverables,
  onToggleDeliverable,
  onUpdateDeliverableTitle,
}) {
  const [editingId, setEditingId] = useState(null);
  const items = Array.isArray(deliverables) ? deliverables : [];
  const completedCount = items.filter((item) => item.done).length;
  const remainingCount = items.length - completedCount;
  const progressPercent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <section
      aria-labelledby="deliverables-checklist-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white">
            <ListChecks className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="deliverables-checklist-heading"
              className="text-lg font-bold tracking-tight text-navy-900"
            >
              Deliverables Checklist
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              Track completion and refine deliverable titles before copying the brief.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
          <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-teal-800">
            {completedCount} completed
          </span>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-slate-700">
            {remainingCount} remaining
          </span>
        </div>
      </div>

      {items.length > 0 && (
        <div className="mb-4">
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Deliverables completion progress"
          >
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium tabular-nums text-slate-500">
            <span>
              {completedCount} of {items.length} done
            </span>
            <span>{progressPercent}% complete</span>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No deliverables were returned for this request.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => {
            const isEditing = editingId === item.id;

            return (
              <li
                key={item.id}
                className={`flex items-start gap-3 rounded-xl border p-3 transition sm:p-3.5 ${
                  item.done
                    ? 'border-teal-200 bg-teal-50/50'
                    : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-1 items-start gap-3">
                  <input
                    id={`deliverable-check-${item.id}`}
                    type="checkbox"
                    checked={Boolean(item.done)}
                    onChange={() => onToggleDeliverable(item.id)}
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-teal-600 focus:ring-2 focus:ring-teal-500"
                  />

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div>
                        <label htmlFor={`deliverable-title-${item.id}`} className="sr-only">
                          Edit deliverable {item.id}
                        </label>
                        <input
                          id={`deliverable-title-${item.id}`}
                          type="text"
                          value={item.title}
                          onChange={(event) =>
                            onUpdateDeliverableTitle(item.id, event.target.value)
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-200"
                          placeholder="Enter deliverable title"
                        />
                      </div>
                    ) : (
                      <label
                        htmlFor={`deliverable-check-${item.id}`}
                        className={`flex cursor-pointer flex-wrap items-center gap-2 text-sm leading-relaxed ${
                          item.done ? 'text-slate-500 line-through' : 'font-medium text-slate-800'
                        }`}
                      >
                        <span className="inline-block rounded bg-slate-200/80 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-navy-900 no-underline">
                          {item.id}
                        </span>
                        <span>{item.title?.trim() || 'Untitled deliverable'}</span>
                      </label>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingId(isEditing ? null : item.id)}
                  aria-label={
                    isEditing ? `Save deliverable ${item.id}` : `Edit deliverable ${item.id}`
                  }
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                    isEditing
                      ? 'border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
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
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
