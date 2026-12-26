import type {
  BehaviourSignal,
  ChatMessage,
  DistressAssessment,
  MargaretProfile as MargaretProfileData,
  SessionMemorySnapshot,
  VoiceGuidance,
} from '../types';
import type { VoiceOption } from '../hooks/useSpeechSynthesis';
import { MargaretProfile } from '../components/MargaretProfile';
import { ChatWindow } from '../components/ChatWindow';
import { SafetyAlert } from '../components/SafetyAlert';

interface SimulationPageProps {
  profile: MargaretProfileData;
  messages: ChatMessage[];
  memory: SessionMemorySnapshot;
  voiceGuidance: VoiceGuidance;
  lastBehaviour: BehaviourSignal | null;
  engineNotice: string;
  isSending: boolean;
  isPaused: boolean;
  isResuming: boolean;
  distress: DistressAssessment | null;
  privacyWarning: string | null;
  error: string | null;
  speechSupported: boolean;
  isSpeaking: boolean;
  autoSpeak: boolean;
  selectedVoiceName: string | null;
  availableVoices: VoiceOption[];
  rateMultiplier: number;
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
  onSelectVoice: (name: string) => void;
  onChangeRate: (rate: number) => void;
  onDismissMicError: () => void;
  onResume: () => void;
  onEndSession: () => void;
}

export function SimulationPage({
  profile,
  messages,
  memory,
  voiceGuidance,
  lastBehaviour,
  engineNotice,
  isSending,
  isPaused,
  isResuming,
  distress,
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
  onResume,
  onEndSession,
}: SimulationPageProps) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DFD3] bg-[#F2EEE6]/70 px-4 py-2 text-[11px] text-[#4C5A70]">
        <span>
          <strong className="font-semibold text-[#1B2A4A]">Engine status:</strong> {engineNotice}
        </span>
        <span className="text-[#517565] font-medium">
          Fictional simulation · No personal data stored
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <MargaretProfile
            profile={profile}
            memory={memory}
            isSpeaking={isSpeaking}
            toneHint={voiceGuidance.tone_hint}
          />
        </div>

        <div className="lg:col-span-8">
          <ChatWindow
            messages={messages}
            lastBehaviour={lastBehaviour}
            isSending={isSending}
            isPaused={isPaused}
            privacyWarning={privacyWarning}
            error={error}
            speechSupported={speechSupported}
            isSpeaking={isSpeaking}
            autoSpeak={autoSpeak}
            selectedVoiceName={selectedVoiceName}
            availableVoices={availableVoices}
            rateMultiplier={rateMultiplier}
            speechError={speechError}
            micSupported={micSupported}
            isListening={isListening}
            interimTranscript={interimTranscript}
            micError={micError}
            onSendMessage={onSendMessage}
            onReplay={onReplay}
            onStartListening={onStartListening}
            onStopListening={onStopListening}
            onToggleAutoSpeak={onToggleAutoSpeak}
            onStopSpeaking={onStopSpeaking}
            onSelectVoice={onSelectVoice}
            onChangeRate={onChangeRate}
            onDismissMicError={onDismissMicError}
          />
        </div>
      </div>

      {isPaused && (
        <SafetyAlert
          distress={distress}
          pauseReason={memory.pause_reason}
          onResume={onResume}
          onEndSession={onEndSession}
          isBusy={isResuming}
        />
      )}
    </main>
  );
}
