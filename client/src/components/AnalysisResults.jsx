import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  AlertTriangle,
  FileText,
  Lock,
  ChevronDown,
  ChevronUp,
  Layers,
} from 'lucide-react';
import RequirementCard from './RequirementCard.jsx';
import { STATUS_META, STATUS_ORDER } from '../utils/statusConfig';

const CATEGORY_ICONS = {
  CONFIRMED: CheckCircle2,
  UNCLEAR: HelpCircle,
  MISSING: AlertTriangle,
};

export default function AnalysisResults({
  analysis,
  onUpdateRequirement,
  activeFilter,
  onFilterChange,
}) {
  const [showOriginalRequest, setShowOriginalRequest] = useState(true);

  const requirements = Array.isArray(analysis.requirements) ? analysis.requirements : [];
  const deliverables = Array.isArray(analysis.deliverables) ? analysis.deliverables : [];

  const counts = {
    ALL: requirements.length,
    CONFIRMED: requirements.filter((r) => r.status === 'CONFIRMED').length,
    UNCLEAR: requirements.filter((r) => r.status === 'UNCLEAR').length,
    MISSING: requirements.filter((r) => r.status === 'MISSING').length,
  };

  const deliverablesDone = deliverables.filter((d) => d.done).length;

  const visibleStatuses =
    activeFilter === 'ALL' ? STATUS_ORDER : STATUS_ORDER.filter((s) => s === activeFilter);

  return (
    <section aria-labelledby="analysis-results-heading" className="space-y-6">
      {/* Header + Step indicator */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
            Step 2 of 3
          </span>
          <h2
            id="analysis-results-heading"
            className="text-xl font-bold tracking-tight text-navy-900 sm:text-2xl"
          >
            Requirement Analysis Breakdown
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Review each requirement alongside its exact client evidence. Click <span className="font-medium text-slate-800">Edit</span> to refine titles or explanations.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 sm:self-auto">
          <Layers className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
          <span className="tabular-nums">
            Deliverables: {deliverablesDone}/{deliverables.length} done
          </span>
        </span>
      </div>

      {/* Dynamic Counts Summary Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" role="group" aria-label="Requirement status summary">
        <button
          type="button"
          onClick={() => onFilterChange('ALL')}
          className={`rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-teal-500 ${
            activeFilter === 'ALL'
              ? 'border-navy-900 bg-navy-900 text-white shadow-sm'
              : 'border-slate-200 bg-white text-navy-900 hover:border-navy-300'
          }`}
          aria-pressed={activeFilter === 'ALL'}
        >
          <p
            className={`text-xs font-semibold uppercase tracking-wider ${
              activeFilter === 'ALL' ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Total
          </p>
          <p className="mt-1.5 text-3xl font-bold tabular-nums">{counts.ALL}</p>
          <p
            className={`mt-1 text-xs ${
              activeFilter === 'ALL' ? 'text-teal-300' : 'text-slate-500'
            }`}
          >
            All requirements
          </p>
        </button>

        {STATUS_ORDER.map((statusKey) => {
          const meta = STATUS_META[statusKey];
          const Icon = CATEGORY_ICONS[statusKey];
          const isActive = activeFilter === statusKey;
          return (
            <button
              key={statusKey}
              type="button"
              onClick={() => onFilterChange(statusKey)}
              className={`rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                meta.metricBgClass
              } ${isActive ? 'ring-2 ring-navy-900/80 shadow-sm' : ''}`}
              aria-pressed={isActive}
            >
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-semibold uppercase tracking-wider ${meta.metricTextClass}`}>
                  {meta.label}
                </p>
                <Icon className={`h-4 w-4 ${meta.metricTextClass}`} aria-hidden="true" />
              </div>
              <p className={`mt-1.5 text-3xl font-bold tabular-nums ${meta.metricTextClass}`}>
                {counts[statusKey]}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {counts.ALL > 0 ? `${Math.round((counts[statusKey] / counts.ALL) * 100)}% of total` : '0% of total'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Original Client Request (Always identifiable and read-only) */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <button
          type="button"
          onClick={() => setShowOriginalRequest((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-teal-500 sm:px-5"
          aria-expanded={showOriginalRequest}
        >
          <div className="flex flex-wrap items-center gap-2">
            <FileText className="h-4 w-4 text-navy-700" aria-hidden="true" />
            <span className="text-sm font-semibold text-navy-900">Original Client Request</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Unchanged source
            </span>
          </div>
          {showOriginalRequest ? (
            <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
          )}
        </button>
        {showOriginalRequest && (
          <div className="border-t border-slate-200 bg-slate-50/80 px-4 py-3.5 sm:px-5">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {analysis.originalRequest?.trim() || 'No original request text recorded.'}
            </p>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter requirements by status">
        {[
          { key: 'ALL', label: `All (${counts.ALL})` },
          { key: 'CONFIRMED', label: `Confirmed (${counts.CONFIRMED})` },
          { key: 'UNCLEAR', label: `Unclear (${counts.UNCLEAR})` },
          { key: 'MISSING', label: `Missing (${counts.MISSING})` },
        ].map((tab) => {
          const isSelected = activeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onFilterChange(tab.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-500 sm:text-sm ${
                isSelected
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:text-teal-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Global empty state when backend returns empty requirements array */}
      {requirements.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <p className="text-base font-semibold text-navy-900">
            No requirements were returned for this request
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            The backend completed successfully with an empty requirements list. Try providing more project detail or review the clarification questions and deliverables below.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {visibleStatuses.map((statusKey) => {
            const meta = STATUS_META[statusKey];
            const Icon = CATEGORY_ICONS[statusKey];
            const groupItems = requirements.filter((r) => r.status === statusKey);

            return (
              <div key={statusKey} className="space-y-3" id={`section-${statusKey.toLowerCase()}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${meta.sectionAccentClass}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-navy-900 sm:text-lg">
                        {meta.heading}{' '}
                        <span className="ml-1 text-sm font-semibold tabular-nums text-slate-500">
                          ({groupItems.length})
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500">{meta.shortDesc}</p>
                    </div>
                  </div>
                </div>

                {groupItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-5 text-sm text-slate-500">
                    {meta.emptyMessage}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {groupItems.map((req) => (
                      <RequirementCard
                        key={req.id}
                        requirement={req}
                        onUpdate={onUpdateRequirement}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
