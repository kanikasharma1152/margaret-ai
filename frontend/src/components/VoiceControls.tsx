import { useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Square, AlertCircle, SlidersHorizontal } from 'lucide-react';
import type { VoiceOption } from '../hooks/useSpeechSynthesis';

interface VoiceControlsProps {
  micSupported: boolean;
  isListening: boolean;
  interimTranscript: string;
  micError: string | null;
  speechSupported: boolean;
  isSpeaking: boolean;
  autoSpeak: boolean;
  selectedVoiceName: string | null;
  availableVoices?: VoiceOption[];
  rateMultiplier?: number;
  speechError: string | null;
  disabled?: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
  onToggleAutoSpeak: () => void;
  onStopSpeaking: () => void;
  onSelectVoice?: (name: string) => void;
  onChangeRate?: (rate: number) => void;
  onDismissMicError: () => void;
}

export function VoiceControls({
  micSupported,
  isListening,
  interimTranscript,
  micError,
  speechSupported,
  isSpeaking,
  autoSpeak,
  selectedVoiceName,
  availableVoices = [],
  rateMultiplier = 1,
  speechError,
  disabled = false,
  onStartListening,
  onStopListening,
  onToggleAutoSpeak,
  onStopSpeaking,
  onSelectVoice,
  onChangeRate,
  onDismissMicError,
}: VoiceControlsProps) {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled || !micSupported}
            onClick={isListening ? onStopListening : onStartListening}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#416180] disabled:cursor-not-allowed disabled:opacity-55 ${
              isListening
                ? 'border-[#883330] bg-[#F9E9E8] text-[#883330] ring-2 ring-[#E7C6C4]'
                : 'border-[#C5D4E3] bg-[#EBF1F6] text-[#26415C] hover:bg-[#DFE9F2]'
            }`}
            aria-pressed={isListening}
          >
            {isListening ? (
              <>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#A64844] opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#A64844]" />
                </span>
                <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                Stop Listening
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                {micSupported ? 'Speak to Margaret' : 'Voice Input Unavailable'}
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!speechSupported}
            onClick={onToggleAutoSpeak}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#416180] disabled:cursor-not-allowed disabled:opacity-55 ${
              autoSpeak && speechSupported
                ? 'border-[#BFD4C9] bg-[#E8F0EC] text-[#2F5242]'
                : 'border-[#E3DCD0] bg-[#F7F4EE] text-[#5B687D]'
            }`}
            aria-pressed={autoSpeak && speechSupported}
          >
            {autoSpeak && speechSupported ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {!speechSupported
                ? 'Audio Unavailable'
                : autoSpeak
                  ? 'Voice Replies On'
                  : 'Voice Replies Off'}
            </span>
          </button>

          {speechSupported && availableVoices.length > 0 && onSelectVoice && (
            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                showSettings
                  ? 'border-[#16243F]/25 bg-[#16243F] text-white'
                  : 'border-[#E3DCD0] bg-[#FAF8F4] text-[#4C5A70] hover:bg-[#EFEAE0]'
              }`}
              aria-expanded={showSettings}
              aria-label="Voice settings"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Voice Settings</span>
            </button>
          )}

          {isSpeaking && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#16243F]/20 bg-[#16243F] px-3 py-1.5 text-xs font-medium text-[#F7F4EE] transition hover:bg-[#263B61]"
            >
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
              Stop Audio
            </button>
          )}
        </div>

        {selectedVoiceName && speechSupported && !showSettings && (
          <span className="hidden max-w-[200px] truncate text-[11px] text-[#6A768C] sm:inline" title={selectedVoiceName}>
            Voice: {selectedVoiceName}
          </span>
        )}
      </div>

      {/* Collapsible Voice & Pace Settings */}
      {showSettings && speechSupported && availableVoices.length > 0 && (
        <div className="animate-fade-up grid gap-3 rounded-xl border border-[#E3DCD0] bg-[#FAF8F4] p-3 text-xs sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-[#16243F]">Browser Voice</span>
            <select
              value={selectedVoiceName ?? ''}
              onChange={(e) => onSelectVoice?.(e.target.value)}
              className="rounded-lg border border-[#D8D0C2] bg-white px-2.5 py-1.5 text-xs text-[#16243F] focus:border-[#416180] focus:outline-none"
            >
              {availableVoices.map((v) => (
                <option key={`${v.name}-${v.lang}`} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </label>

          {onChangeRate && (
            <label className="flex flex-col gap-1">
              <span className="flex items-center justify-between font-semibold text-[#16243F]">
                <span>Speaking Pace</span>
                <span className="font-medium text-[#416180]">{rateMultiplier.toFixed(2)}×</span>
              </span>
              <input
                type="range"
                min={0.75}
                max={1.25}
                step={0.05}
                value={rateMultiplier}
                onChange={(e) => onChangeRate(Number(e.target.value))}
                className="mt-1 accent-[#16243F]"
              />
            </label>
          )}
        </div>
      )}

      {isListening && (
        <div className="flex items-center gap-2 rounded-xl border border-[#BFD4C9] bg-[#E8F0EC] px-3 py-2 text-xs text-[#2F5242]">
          <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-[#4A6F5F]" />
          <span className="font-medium">Listening…</span>
          <span className="truncate italic text-[#406353]">
            {interimTranscript || 'Speak clearly into your microphone.'}
          </span>
        </div>
      )}

      {!micSupported && (
        <p className="text-[11px] text-[#647187]">
          This browser does not support Web Speech recognition. Text input works fully below.
        </p>
      )}

      {(micError || speechError) && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-xl border border-[#E8D5B2] bg-[#FBF3E2] px-3 py-2 text-xs text-[#7A4E10]"
        >
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{micError ?? speechError}</span>
          </span>
          {micError && (
            <button
              type="button"
              onClick={onDismissMicError}
              className="shrink-0 font-semibold underline-offset-2 hover:underline"
            >
              Dismiss
            </button>
          )}
        </div>
      )}
    </div>
  );
}
