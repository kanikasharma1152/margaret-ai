import { HeartHandshake, PauseCircle, PlayCircle, LogOut } from 'lucide-react';
import type { DistressAssessment } from '../types';

interface SafetyAlertProps {
  distress: DistressAssessment | null;
  pauseReason?: string | null;
  onResume: () => void;
  onEndSession: () => void;
  isBusy?: boolean;
}

export function SafetyAlert({
  distress,
  pauseReason,
  onResume,
  onEndSession,
  isBusy = false,
}: SafetyAlertProps) {
  const supportiveMessage =
    distress?.supportive_message ||
    "Let's pause the simulation right here. You don't need to continue right now—take a moment and speak with your trainer if you'd like support.";

  const recommendedAction =
    distress?.recommended_action ||
    pauseReason ||
    'Speak with your human trainer or supervisor before continuing.';

  const canResume = distress ? distress.can_resume : true;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="safety-alert-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2A4A]/45 p-4 backdrop-blur-sm"
    >
      <div className="animate-fade-up w-full max-w-lg rounded-2xl border border-[#CBD8E6] bg-white p-6 shadow-xl sm:p-7">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDF2F7] text-[#35516B]">
            <PauseCircle className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h2 id="safety-alert-title" className="text-lg font-semibold text-[#1B2A4A]">
              Simulation Paused for Your Wellbeing
            </h2>
            <p className="mt-1 text-xs font-medium text-[#517565]">
              Margaret’s roleplay has stopped. Taking a break is never penalized.
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-xl border border-[#EDE8DE] bg-[#F8F6F1] p-4 font-serif text-[15px] leading-relaxed text-[#1B2A4A]">
          {supportiveMessage}
        </p>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#C5D9CF] bg-[#E9F1ED] p-3.5 text-xs leading-relaxed text-[#2F5242]">
          <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-[#517565]" aria-hidden="true" />
          <div>
            <p className="font-semibold">Recommended next step</p>
            <p className="mt-0.5">{recommendedAction}</p>
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-[#647187]">
          This simulator is a training tool and does not diagnose or treat mental health
          conditions. Please reach out to your human trainer or support contact if you feel
          unwell.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={onEndSession}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DDD7CB] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B2A4A] transition hover:bg-[#F8F6F1] disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            End Session
          </button>
          {canResume && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onResume}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B2A4A] px-4 py-2.5 text-sm font-semibold text-[#F8F6F1] shadow-sm transition hover:bg-[#2E426B] disabled:opacity-60"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              Resume When Ready
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
