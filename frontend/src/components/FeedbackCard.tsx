import { CheckCircle2, ArrowUpRight, Quote, Info } from 'lucide-react';
import type { CategoryAssessment } from '../types';

interface FeedbackCardProps {
  assessment: CategoryAssessment;
}

const RATING_STYLES: Record<CategoryAssessment['rating'], string> = {
  Strong: 'border-[#C5D9CF] bg-[#E9F1ED] text-[#2F5242]',
  Developing: 'border-[#CBD8E6] bg-[#EDF2F7] text-[#35516B]',
  'Needs Attention': 'border-[#E8D5B2] bg-[#FCF4E4] text-[#8C5A13]',
  'Insufficient Evidence': 'border-[#E5DFD3] bg-[#F2EEE6] text-[#5B687D]',
};

export function FeedbackCard({ assessment }: FeedbackCardProps) {
  return (
    <article className="rounded-2xl border border-[#E5DFD3] bg-white p-6 shadow-[0_1px_3px_rgba(27,42,74,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-[#1B2A4A]">{assessment.category}</h3>
          <p className="mt-1 text-sm leading-relaxed text-[#435066]">{assessment.summary}</p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold ${RATING_STYLES[assessment.rating]}`}
        >
          {assessment.rating}
        </span>
      </div>

      {assessment.evidence_quotes.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#EDE8DE] bg-[#FAF9F6] p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B687D]">
            <Quote className="h-3.5 w-3.5" aria-hidden="true" />
            Observed Evidence from Your Conversation
          </p>
          <ul className="mt-2 space-y-2">
            {assessment.evidence_quotes.map((quote, idx) => (
              <li
                key={`${assessment.category}-q-${idx}`}
                className="border-l-2 border-[#466685]/40 pl-3 font-serif text-[14px] italic text-[#2B3952]"
              >
                “{quote}”
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold text-[#2F5242]">What Went Well</p>
          {assessment.strengths.length === 0 ? (
            <p className="mt-1.5 text-xs italic text-[#737F93]">
              No specific strengths recorded for this category yet.
            </p>
          ) : (
            <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-[#3E4C63]">
              {assessment.strengths.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#517565]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold text-[#35516B]">Suggestions to Strengthen</p>
          <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-[#3E4C63]">
            {assessment.improvements.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <ArrowUpRight
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#466685]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {assessment.uncertainty_note && (
        <p className="mt-4 flex items-start gap-1.5 border-t border-[#F0EBE1] pt-3 text-[11px] leading-relaxed text-[#647187]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7A8599]" aria-hidden="true" />
          <span>{assessment.uncertainty_note}</span>
        </p>
      )}
    </article>
  );
}
