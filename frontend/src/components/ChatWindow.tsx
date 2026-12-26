import { useEffect, useRef, useState } from 'react';
import { Send, AlertTriangle, Lightbulb, Sparkles } from 'lucide-react';
import type { BehaviourSignal, ChatMessage } from '../types';
import type { VoiceOption } from '../hooks/useSpeechSynthesis';
import { MessageBubble } from './MessageBubble';
import { VoiceControls } from './VoiceControls';

interface ChatWindowProps {
  messages: ChatMessage[];
  lastBehaviour: BehaviourSignal | null;
  isSending: boolean;
  isPaused: boolean;
  privacyWarning: string | null;
  error: string | null;
  speechSupported: boolean;
  isSpeaking: boolean;
  autoSpeak: boolean;
  selectedVoiceName: string | null;
  availableVoices?: VoiceOption[];
  rateMultiplier?: number;
  speechError: string | null;
  micSupported: boolean;
  isListening: boolean;
  interimTranscript: string;
  micError: string | null;
  onSendMessage: (text: string, mode: 'text' | 'voice') => Promise<void>;
  onReplay: (text: string) => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onToggleAutoSpeak: () => void;
  onStopSpeaking: () => void;
  onSelectVoice?: (name: string) => void;
  onChangeRate?: (rate: number) => void;
  onDismissMicError: () => void;
}

const STARTER_PROMPTS = [
  'Hello Margaret, how are you feeling today?',
  'What is making you worried about having a shower today?',
  'Would you prefer a warm cup of Earl Grey tea first?',
];

const QUICK_PRACTICE_PHRASES = [
  'We could use a non-slip mat and a shower chair.',
  'We can warm up the towels and check the water first.',
  "Would you prefer a warm flannel wash instead?",
  "That's completely okay—I respect your decision.",
];

const MAX_CHARS = 1200;

export function ChatWindow({
  messages,
  lastBehaviour,
  isSending,
  isPaused,
  privacyWarning,
  error,
  speechSupported,
  isSpeaking,
  autoSpeak,
  selectedVoiceName,
  availableVoices,
  rateMultiplier,
  speechError,
  micSupported,
  isListening,
  interimTranscript,
  micError,
  onSendMessage,
  onReplay,
  onStartListening,
  onStopListening,
  onToggleAutoSpeak,
  onStopSpeaking,
  onSelectVoice,
  onChangeRate,
  onDismissMicError,
}: ChatWindowProps) {
  const [draft, setDraft] = useState('');
  const [showCoachTips, setShowCoachTips] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending || isPaused) return;
    setDraft('');
    await onSendMessage(trimmed, 'text');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const showStarterPrompts =
    messages.filter((m) => m.role === 'student').length === 0 && !isPaused;

  return (
    <section className="editorial-card flex h-[calc(100vh-10.5rem)] min-h-[580px] flex-col overflow-hidden rounded-3xl">
      {/* Header status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE7DC] bg-[#FAF8F4] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <img
            src="/images/margaret-portrait.jpg"
            alt=""
            className="h-9 w-9 rounded-xl border border-[#E3DCD0] object-cover lg:hidden"
          />
          <div>
            <h2 className="text-sm font-semibold text-[#16243F]">Conversation with Margaret</h2>
            <p className="text-[11px] text-[#647187]">
              Speak gently, listen actively, and honour her right to refuse.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCoachTips((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
              showCoachTips
                ? 'border-[#BFD4C9] bg-[#E8F0EC] text-[#2D5040]'
                : 'border-[#E3DCD0] bg-white text-[#5B687D] hover:bg-[#F7F4EE]'
            }`}
            aria-pressed={showCoachTips}
          >
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            Coach Tips {showCoachTips ? 'On' : 'Off'}
          </button>

          {lastBehaviour && (
            <div className="hidden items-center gap-1.5 rounded-full border border-[#E3DCD0] bg-white px-2.5 py-1 text-[11px] text-[#4A5870] sm:flex">
              <span className="font-semibold text-[#16243F] capitalize">
                {lastBehaviour.classification}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Transcript stream */}
      <div className="chat-scroll flex-1 space-y-4 overflow-y-auto bg-[#FCFBF8] px-4 py-5 sm:px-6">
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            onReplay={onReplay}
            speechSupported={speechSupported}
          />
        ))}

        {isSending && (
          <div className="flex items-center gap-2.5 px-1 text-xs text-[#5B687D]">
            <img
              src="/images/margaret-portrait.jpg"
              alt=""
              className="h-7 w-7 rounded-full border border-[#E3DCD0] object-cover opacity-85"
            />
            <span className="inline-flex gap-1">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#416180] [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#416180] [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#416180]" />
            </span>
            <span>Margaret is thinking…</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Optional live coach tip banner */}
      {showCoachTips && lastBehaviour && lastBehaviour.coach_tip && !isPaused && (
        <div
          className={`flex items-start gap-2 border-t px-5 py-2.5 text-xs ${
            lastBehaviour.classification === 'forceful'
              ? 'border-[#E7C6C4] bg-[#F9E9E8] text-[#883330]'
              : lastBehaviour.classification === 'rushed'
                ? 'border-[#E8D5B2] bg-[#FBF3E2] text-[#865611]'
                : lastBehaviour.classification === 'respectful'
                  ? 'border-[#BFD4C9] bg-[#E8F0EC] text-[#284A3A]'
                  : 'border-[#C5D4E3] bg-[#EBF1F6] text-[#2F4C67]'
          }`}
        >
          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold capitalize">{lastBehaviour.classification} turn:</strong>{' '}
            {lastBehaviour.coach_tip}
          </span>
        </div>
      )}

      {privacyWarning && (
        <div className="flex items-center gap-2 border-t border-[#E8D5B2] bg-[#FBF3E2] px-5 py-2 text-xs text-[#7A4E10]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{privacyWarning}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="border-t border-[#E7C6C4] bg-[#F9E9E8] px-5 py-2 text-xs text-[#883330]"
        >
          {error}
        </div>
      )}

      {/* Composer & voice controls */}
      <div className="border-t border-[#E3DCD0] bg-white px-4 py-3.5 sm:px-5">
        {showStarterPrompts && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setDraft(prompt)}
                className="rounded-full border border-[#E3DCD0] bg-[#F7F4EE] px-3 py-1 text-[11px] font-medium text-[#3F4D63] transition hover:border-[#BFD4C9] hover:bg-[#E8F0EC] hover:text-[#16243F]"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {!showStarterPrompts && !isPaused && (
          <div className="mb-2.5">
            <button
              type="button"
              onClick={() => setShowSuggestions((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#416180] hover:text-[#16243F]"
              aria-expanded={showSuggestions}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {showSuggestions ? 'Hide practice phrases' : 'Show practice phrases'}
            </button>
            {showSuggestions && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_PRACTICE_PHRASES.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => {
                      setDraft(phrase);
                      inputRef.current?.focus();
                    }}
                    className="rounded-full border border-[#C5D4E3] bg-[#EBF1F6]/70 px-3 py-1 text-[11px] font-medium text-[#2A4663] transition hover:bg-[#EBF1F6] hover:text-[#16243F]"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <VoiceControls
          micSupported={micSupported}
          isListening={isListening}
          interimTranscript={interimTranscript}
          micError={micError}
          speechSupported={speechSupported}
          isSpeaking={isSpeaking}
          autoSpeak={autoSpeak}
          selectedVoiceName={selectedVoiceName}
          availableVoices={availableVoices}
          rateMultiplier={rateMultiplier}
          speechError={speechError}
          disabled={isSending || isPaused}
          onStartListening={onStartListening}
          onStopListening={onStopListening}
          onToggleAutoSpeak={onToggleAutoSpeak}
          onStopSpeaking={onStopSpeaking}
          onSelectVoice={onSelectVoice}
          onChangeRate={onChangeRate}
          onDismissMicError={onDismissMicError}
        />

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-3 flex items-end gap-2.5">
          <label htmlFor="student-message-input" className="sr-only">
            Your message to Margaret
          </label>
          <textarea
            id="student-message-input"
            ref={inputRef}
            rows={2}
            maxLength={MAX_CHARS}
            value={draft}
            disabled={isSending || isPaused}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isPaused
                ? 'Simulation is paused — resume or end session above.'
                : 'Type what you would like to say to Margaret… (Enter to send)'
            }
            className="flex-1 resize-none rounded-2xl border border-[#D9D2C5] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#16243F] placeholder:text-[#8690A2] transition focus:border-[#416180] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#416180]/15 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSending || isPaused || !draft.trim()}
            className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#16243F] px-5 text-sm font-semibold text-[#F7F4EE] shadow-sm transition hover:bg-[#263B61] disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16243F] focus-visible:ring-offset-2"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
        <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-[#7A8599]">
          <span>Press Enter to send · Shift+Enter for new line</span>
          <span className={draft.length > MAX_CHARS - 100 ? 'font-semibold text-[#865611]' : ''}>
            {draft.length} / {MAX_CHARS}
          </span>
        </div>
      </div>
    </section>
  );
}
