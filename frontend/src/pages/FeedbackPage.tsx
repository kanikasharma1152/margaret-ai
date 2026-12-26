import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Printer,
  Download,
  TrendingUp,
  History,
  Trash2,
} from 'lucide-react';
import type { ChatMessage, FeedbackReport } from '../types';
import { FeedbackCard } from '../components/FeedbackCard';
import { RapportChart } from '../components/RapportChart';

interface FeedbackPageProps {
  report: FeedbackReport;
  transcript: ChatMessage[];
  onStartNewSession: () => void;
  onReturnHome: () => void;
}

interface SavedPracticeSummary {
  session_id: string;
  date: string;
  total_turns: number;
  respectful: number;
  rushed: number;
  forceful: number;
  refusal_respected: boolean;
  paused: boolean;
}

const HISTORY_KEY = 'margaret_ai_practice_history_v1';

function loadHistory(): SavedPracticeSummary[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedPracticeSummary[]) : [];
  } catch {
    return [];
  }
}

function saveToHistory(report: FeedbackReport): SavedPracticeSummary[] {
  if (report.total_student_turns === 0) return loadHistory();
  try {
    const existing = loadHistory().filter((item) => item.session_id !== report.session_id);
    const entry: SavedPracticeSummary = {
      session_id: report.session_id,
      date: report.generated_at,
      total_turns: report.total_student_turns,
      respectful: report.respectful_turns,
      rushed: report.rushed_turns,
      forceful: report.forceful_turns,
      refusal_respected: report.refusal_respected,
      paused: report.paused_or_escalated,
    };
    const next = [entry, ...existing].slice(0, 5);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function FeedbackPage({
  report,
  transcript,
  onStartNewSession,
  onReturnHome,
}: FeedbackPageProps) {
  const [showTranscript, setShowTranscript] = useState(false);
  const [history, setHistory] = useState<SavedPracticeSummary[]>([]);

  useEffect(() => {
    setHistory(saveToHistory(report));
  }, [report]);

  const handleClearHistory = () => {
    try {
      window.localStorage.removeItem(HISTORY_KEY);
    } catch {
      // Ignore storage errors.
    }
    setHistory([]);
  };

  const handleDownloadMarkdown = () => {
    const lines: string[] = [
      '# Margaret AI — Session Feedback Report',
      '',
      `- **Generated:** ${new Date(report.generated_at).toLocaleString()}`,
      `- **Engine Mode:** ${report.engine_mode}`,
      `- **Student Turns:** ${report.total_student_turns} (Respectful: ${report.respectful_turns}, Neutral: ${report.neutral_turns}, Rushed: ${report.rushed_turns}, Forceful: ${report.forceful_turns})`,
      `- **Refusal Respected:** ${report.refusal_respected ? 'Yes' : 'Not observed'}`,
      `- **Paused / Escalated Safely:** ${report.paused_or_escalated ? 'Yes (no penalty)' : 'No'}`,
      '',
      '## Overall Summary',
      report.overall_summary,
      '',
      `> ${report.outcome_note}`,
      '',
      '## Category Assessments',
      ...report.categories.flatMap((cat) => [
        `### ${cat.category} — ${cat.rating}`,
        cat.summary,
        ...(cat.evidence_quotes.length ? ['**Observed Evidence:**', ...cat.evidence_quotes.map((q) => `- "${q}"`)] : []),
        ...(cat.strengths.length ? ['**Strengths:**', ...cat.strengths.map((s) => `- ${s}`)] : []),
        ...(cat.improvements.length ? ['**Suggestions:**', ...cat.improvements.map((i) => `- ${i}`)] : []),
        '',
      ]),
      '## Transcript',
      ...transcript.map((m) => `- **${m.role.toUpperCase()}**: ${m.content}`),
      '',
      '---',
      `*${report.disclaimer}*`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `margaret-ai-feedback-${report.session_id.slice(0, 8)}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Header summary card */}
      <section className="editorial-card-elevated rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex max-w-2xl items-start gap-4">
            <img
              src="/images/margaret-portrait.jpg"
              alt="Margaret Holloway"
              className="hidden h-16 w-16 shrink-0 rounded-2xl border-2 border-white object-cover shadow-md ring-2 ring-[#BFD4C9] sm:block"
            />
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFD4C9] bg-[#E8F0EC] px-3 py-1 text-xs font-semibold text-[#2E5040]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Session Feedback Report
              </span>
              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#16243F] sm:text-3xl">
                Your Communication Assessment
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#3E4C63] sm:text-[15px]">
                {report.overall_summary}
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D8D0C2] bg-white px-4 py-2.5 text-xs font-semibold text-[#16243F] transition hover:bg-[#F7F4EE]"
            >
              <Download className="h-4 w-4 text-[#4A6F5F]" aria-hidden="true" />
              Export .md
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D8D0C2] bg-white px-4 py-2.5 text-xs font-semibold text-[#16243F] transition hover:bg-[#F7F4EE]"
            >
              <Printer className="h-4 w-4 text-[#416180]" aria-hidden="true" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onStartNewSession}
              className="inline-flex items-center gap-2 rounded-xl bg-[#16243F] px-4 py-2.5 text-xs font-semibold text-[#F7F4EE] shadow-sm transition hover:bg-[#263B61]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Practice Again
            </button>
          </div>
        </div>

        {/* Observed session summary counts */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-2xl border border-[#EDE7DC] bg-[#FAF8F4] p-3 text-center">
            <p className="text-xl font-bold text-[#16243F]">{report.total_student_turns}</p>
            <p className="text-[11px] font-medium text-[#5B687D]">Student Turns</p>
          </div>
          <div className="rounded-2xl border border-[#BFD4C9] bg-[#E8F0EC] p-3 text-center">
            <p className="text-xl font-bold text-[#264838]">{report.respectful_turns}</p>
            <p className="text-[11px] font-medium text-[#2E5040]">Respectful</p>
          </div>
          <div className="rounded-2xl border border-[#C5D4E3] bg-[#EBF1F6] p-3 text-center">
            <p className="text-xl font-bold text-[#2E4B66]">{report.neutral_turns}</p>
            <p className="text-[11px] font-medium text-[#416180]">Neutral</p>
          </div>
          <div className="rounded-2xl border border-[#E8D5B2] bg-[#FBF3E2] p-3 text-center">
            <p className="text-xl font-bold text-[#865611]">{report.rushed_turns}</p>
            <p className="text-[11px] font-medium text-[#865611]">Rushed</p>
          </div>
          <div className="rounded-2xl border border-[#E7C6C4] bg-[#F9E9E8] p-3 text-center">
            <p className="text-xl font-bold text-[#883330]">{report.forceful_turns}</p>
            <p className="text-[11px] font-medium text-[#883330]">Forceful</p>
          </div>
        </div>

        {/* Consent-first banner */}
        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-[#BFD4C9] bg-[#E8F0EC]/75 px-4 py-2.5 text-xs text-[#264838]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#4A6F5F]" aria-hidden="true" />
          <span className="font-medium">{report.outcome_note}</span>
        </div>

        {report.paused_or_escalated && (
          <div className="mt-3 rounded-2xl border border-[#C5D4E3] bg-[#EBF1F6] px-4 py-2.5 text-xs text-[#26415C]">
            <strong>Wellbeing pause noted:</strong> This session included a pause or trainer
            escalation. Responsible self-care and seeking support are never penalized.
          </div>
        )}
      </section>

      {/* Real Rapport Trajectory Chart */}
      {report.rapport_history && report.rapport_history.length >= 2 && (
        <section className="editorial-card mt-6 rounded-3xl p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#16243F]">
                <TrendingUp className="h-4 w-4 text-[#4A6F5F]" aria-hidden="true" />
                Comfort &amp; Trust Trajectory
              </h2>
              <p className="mt-0.5 text-xs text-[#5B687D]">
                Turn-by-turn response of Margaret’s comfort and trust during your actual conversation.
              </p>
            </div>
          </div>
          <RapportChart points={report.rapport_history} />
        </section>
      )}

      {/* Key takeaways */}
      {report.key_takeaways.length > 0 && (
        <section className="mt-6 rounded-3xl border border-[#E3DCD0] bg-[#EFEAE0]/70 p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[#16243F]">Actionable Next Steps</h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#39465C]">
            {report.key_takeaways.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#4A6F5F]"
                  aria-hidden="true"
                />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Five category assessments */}
      <section className="mt-6 space-y-4" aria-label="Detailed category assessments">
        {report.categories.map((cat) => (
          <FeedbackCard key={cat.category} assessment={cat} />
        ))}
      </section>

      {/* Collapsible transcript */}
      <section className="editorial-card mt-6 rounded-3xl p-5">
        <button
          type="button"
          onClick={() => setShowTranscript((prev) => !prev)}
          className="flex w-full items-center justify-between text-left text-sm font-semibold text-[#16243F]"
          aria-expanded={showTranscript}
        >
          <span>Full Session Transcript ({transcript.length} messages)</span>
          {showTranscript ? (
            <ChevronUp className="h-4 w-4 text-[#416180]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#416180]" aria-hidden="true" />
          )}
        </button>

        {showTranscript && (
          <ol className="mt-4 space-y-3 border-t border-[#EDE7DC] pt-4 text-xs">
            {transcript.map((msg) => (
              <li key={msg.id} className="rounded-xl border border-[#EDE7DC] bg-[#FAF8F4] p-3">
                <div className="flex flex-wrap items-center gap-2 font-semibold text-[#16243F]">
                  <span className="capitalize">
                    {msg.role === 'student'
                      ? 'Student'
                      : msg.role === 'margaret'
                        ? 'Margaret'
                        : 'System'}
                  </span>
                  {msg.behaviour_tag && (
                    <span className="rounded-full border border-[#C5D4E3] bg-white px-2 py-0.5 text-[10px] font-medium capitalize text-[#416180]">
                      {msg.behaviour_tag}
                    </span>
                  )}
                </div>
                <p className="mt-1 leading-relaxed text-[#39465C]">{msg.content}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Privacy-safe local practice history (summary counts only, no text stored) */}
      {history.length > 0 && (
        <section className="editorial-card no-print mt-6 rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[#16243F]">
                <History className="h-4 w-4 text-[#416180]" aria-hidden="true" />
                Recent Local Practice History
              </h2>
              <p className="text-[11px] text-[#647187]">
                Stored only in your browser as anonymous turn counts — no conversation text is saved.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E3DCD0] px-2.5 py-1 text-[11px] font-medium text-[#5B687D] transition hover:bg-[#F7F4EE] hover:text-[#883330]"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Clear
            </button>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EDE7DC] text-[11px] font-semibold text-[#5B687D]">
                  <th className="py-2 pr-3">Session</th>
                  <th className="py-2 pr-3">Turns</th>
                  <th className="py-2 pr-3">Respectful</th>
                  <th className="py-2 pr-3">Rushed</th>
                  <th className="py-2 pr-3">Forceful</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE4]">
                {history.map((item) => (
                  <tr key={item.session_id} className="text-[#39465C]">
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {new Date(item.date).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {item.session_id === report.session_id && (
                        <span className="ml-2 rounded-full bg-[#E8F0EC] px-2 py-0.5 text-[10px] font-semibold text-[#2E5040]">
                          Current
                        </span>
                      )}
                    </td>
                    <td className="py-2 pr-3 font-medium">{item.total_turns}</td>
                    <td className="py-2 pr-3 text-[#2E5040] font-semibold">{item.respectful}</td>
                    <td className="py-2 pr-3 text-[#865611]">{item.rushed}</td>
                    <td className="py-2 pr-3 text-[#883330]">{item.forceful}</td>
                    <td className="py-2 text-[11px]">
                      {item.refusal_respected ? 'Refusal respected' : item.paused ? 'Paused safely' : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Footer disclaimer & navigation */}
      <div className="no-print mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E3DCD0] pt-6">
        <p className="max-w-2xl text-[11px] leading-relaxed text-[#647187]">{report.disclaimer}</p>
        <button
          type="button"
          onClick={onReturnHome}
          className="text-xs font-semibold text-[#416180] underline-offset-4 hover:text-[#16243F] hover:underline"
        >
          Back to Overview
        </button>
      </div>
    </main>
  );
}
