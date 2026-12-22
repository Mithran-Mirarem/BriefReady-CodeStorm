import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  FileSearch,
  Sparkles,
} from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import RequestInput from './components/RequestInput.jsx';
import AnalysisResults from './components/AnalysisResults.jsx';
import ClientQuestions from './components/ClientQuestions.jsx';
import DeliverablesChecklist from './components/DeliverablesChecklist.jsx';
import BriefEditor from './components/BriefEditor.jsx';
import { analyzeRequest } from './services/api.js';

export default function App() {
  const [requestText, setRequestText] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [apiError, setApiError] = useState('');
  const abortControllerRef = useRef(null);

  const handleRequestChange = (nextValue) => {
    setRequestText(nextValue);
    if (validationError && nextValue.trim()) {
      setValidationError('');
    }
    if (apiError) {
      setApiError('');
    }
  };

  const handleClearInput = () => {
    setRequestText('');
    setValidationError('');
    setApiError('');
  };

  const handleResetAll = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setRequestText('');
    setAnalysis(null);
    setActiveFilter('ALL');
    setIsLoading(false);
    setValidationError('');
    setApiError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyze = async () => {
    const trimmed = requestText.trim();
    if (!trimmed) {
      setValidationError('Please paste or type a client project request before analyzing.');
      setApiError('');
      return;
    }

    setValidationError('');
    setApiError('');

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    try {
      const result = await analyzeRequest(trimmed, { signal: controller.signal });
      setAnalysis(result);
      setActiveFilter('ALL');
    } catch (err) {
      if (err?.code !== 'ABORTED') {
        setApiError(
          err?.message || 'An unexpected error occurred while analyzing the request.'
        );
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsLoading(false);
    }
  };

  // Editing handlers — never modify status, evidence, or originalRequest
  const handleUpdateSummary = (nextSummary) => {
    setAnalysis((prev) => (prev ? { ...prev, summary: nextSummary } : prev));
  };

  const handleUpdateRequirement = (id, patch) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        requirements: prev.requirements.map((req) => {
          if (req.id !== id) return req;
          return {
            ...req,
            title: patch.title !== undefined ? patch.title : req.title,
            reason: patch.reason !== undefined ? patch.reason : req.reason,
            // Explicitly preserve classification status & original evidence
            status: req.status,
            evidence: req.evidence,
          };
        }),
      };
    });
  };

  const handleUpdateQuestion = (id, nextQuestionText) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clientQuestions: prev.clientQuestions.map((q) =>
          q.id === id ? { ...q, question: nextQuestionText } : q
        ),
      };
    });
  };

  const handleToggleDeliverable = (id) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: prev.deliverables.map((d) =>
          d.id === id ? { ...d, done: !d.done } : d
        ),
      };
    });
  };

  const handleUpdateDeliverableTitle = (id, nextTitle) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: prev.deliverables.map((d) =>
          d.id === id ? { ...d, title: nextTitle } : d
        ),
      };
    });
  };

  const handleJumpToBrief = () => {
    const el = document.getElementById('final-brief-editor');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar
        hasResults={Boolean(analysis)}
        onReset={handleResetAll}
        onJumpToBrief={handleJumpToBrief}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <RequestInput
          value={requestText}
          onChange={handleRequestChange}
          onSubmit={handleAnalyze}
          onClear={handleClearInput}
          isLoading={isLoading}
          validationError={validationError}
          apiError={apiError}
          hasResults={Boolean(analysis)}
        />

        {/* Loading skeleton while waiting for backend */}
        {isLoading && (
          <div
            aria-live="polite"
            aria-busy="true"
            className="space-y-4 rounded-2xl border border-teal-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="h-3 w-3 animate-pulse rounded-full bg-teal-500" />
              <p className="text-sm font-semibold text-navy-900">
                Analyzing client request via backend API…
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="h-24 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[0, 1].map((idx) => (
                <div key={idx} className="h-36 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          </div>
        )}

        {/* Helpful onboarding workflow overview before first analysis */}
        {!analysis && !isLoading && (
          <section
            aria-label="How BriefReady works"
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <FileSearch className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-sm font-bold text-navy-900">1. Paste & Analyze</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Drop in any unstructured client email or chat message and run a live analysis against the BriefReady backend.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-sm font-bold text-navy-900">2. Verify Evidence</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Inspect <span className="font-medium text-teal-700">Confirmed</span>,{' '}
                <span className="font-medium text-amber-700">Unclear</span>, and{' '}
                <span className="font-medium text-rose-700">Missing</span> items linked to exact client quotes.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <ClipboardCopy className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-sm font-bold text-navy-900">3. Edit & Copy Brief</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Refine requirements, questions, checklist states, and summary — then copy a ready-to-share brief in one click.
              </p>
            </div>
          </section>
        )}

        {/* Full Analysis Output */}
        {analysis && !isLoading && (
          <div className="space-y-8">
            <AnalysisResults
              analysis={analysis}
              onUpdateRequirement={handleUpdateRequirement}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ClientQuestions
                questions={analysis.clientQuestions}
                requirements={analysis.requirements}
                onUpdateQuestion={handleUpdateQuestion}
              />
              <DeliverablesChecklist
                deliverables={analysis.deliverables}
                onToggleDeliverable={handleToggleDeliverable}
                onUpdateDeliverableTitle={handleUpdateDeliverableTitle}
              />
            </div>

            <BriefEditor
              analysis={analysis}
              onUpdateSummary={handleUpdateSummary}
              onUpdateRequirement={handleUpdateRequirement}
              onUpdateQuestion={handleUpdateQuestion}
              onToggleDeliverable={handleToggleDeliverable}
              onUpdateDeliverableTitle={handleUpdateDeliverableTitle}
            />
          </div>
        )}
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-navy-900">BriefReady</strong> · CodeWarriors India 2026
            </span>
          </div>
          <span>Structured briefs powered by real-time requirement analysis</span>
        </div>
      </footer>
    </div>
  );
}
