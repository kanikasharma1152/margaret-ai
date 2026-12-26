import { Volume2, ShieldAlert } from 'lucide-react';
import type { BehaviourType, ChatMessage } from '../types';

interface MessageBubbleProps {
  message: ChatMessage;
  onReplay?: (text: string) => void;
  speechSupported?: boolean;
}

const BEHAVIOUR_BADGES: Record<BehaviourType, { label: string; className: string }> = {
  respectful: {
    label: 'Respectful',
    className: 'border-[#BFD4C9] bg-[#E8F0EC] text-[#2D5040]',
  },
  neutral: {
    label: 'Neutral',
    className: 'border-[#C5D4E3] bg-[#EBF1F6] text-[#35526E]',
  },
  rushed: {
    label: 'Rushed',
    className: 'border-[#E8D5B2] bg-[#FBF3E2] text-[#865611]',
  },
  forceful: {
    label: 'Forceful',
    className: 'border-[#E7C6C4] bg-[#F9E9E8] text-[#883330]',
  },
};

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function MessageBubble({
  message,
  onReplay,
  speechSupported = false,
}: MessageBubbleProps) {
  if (message.role === 'system') {
    return (
      <div className="animate-fade-up mx-auto my-2 flex max-w-xl items-start gap-2.5 rounded-2xl border border-[#C5D4E3] bg-[#EBF1F6] px-4 py-3 text-xs leading-relaxed text-[#26415C]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#416180]" aria-hidden="true" />
        <span>{message.content}</span>
      </div>
    );
  }

  const isStudent = message.role === 'student';
  const badge = message.behaviour_tag ? BEHAVIOUR_BADGES[message.behaviour_tag] : null;

  return (
    <div
      className={`animate-fade-up flex items-end gap-2.5 ${
        isStudent ? 'justify-end' : 'justify-start'
      }`}
    >
      {!isStudent && (
        <img
          src="/images/margaret-portrait.jpg"
          alt=""
          className="mb-1 h-8 w-8 shrink-0 rounded-full border border-[#E3DCD0] object-cover shadow-sm"
        />
      )}

      <div className={`flex max-w-[85%] flex-col gap-1 sm:max-w-[76%] ${isStudent ? 'items-end' : 'items-start'}`}>
        <div
          className={`flex items-center gap-2 px-1 text-[11px] font-medium text-[#647187] ${
            isStudent ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          <span className="text-[#16243F]">{isStudent ? 'You (Care Student)' : 'Margaret'}</span>
          <span>{formatTime(message.timestamp)}</span>
          {isStudent && badge && (
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
            >
              {badge.label}
            </span>
          )}
        </div>

        <div
          className={`relative rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isStudent
              ? 'rounded-br-sm bg-[#16243F] text-[#F7F4EE] shadow-sm'
              : 'rounded-bl-sm border border-[#E3DCD0] bg-white text-[#16243F] shadow-[0_2px_8px_-4px_rgba(22,36,63,0.08)] font-serif text-[15.5px]'
          }`}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>

          {!isStudent && speechSupported && onReplay && (
            <button
              type="button"
              onClick={() => onReplay(message.content)}
              className="mt-2 inline-flex items-center gap-1 rounded-lg border border-[#E3DCD0] bg-[#FAF8F4] px-2 py-1 font-sans text-[11px] font-medium text-[#416180] transition hover:border-[#C5D4E3] hover:bg-[#EBF1F6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#416180]"
              aria-label="Play Margaret's message aloud"
            >
              <Volume2 className="h-3 w-3" aria-hidden="true" />
              Listen
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
