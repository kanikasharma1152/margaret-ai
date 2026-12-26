import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { SimulationPage } from './pages/SimulationPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { api } from './services/api';
import type {
  AppView,
  BehaviourSignal,
  ChatMessage,
  DistressAssessment,
  FeedbackReport,
  HealthResponse,
  MargaretProfile,
  SessionMemorySnapshot,
  VoiceGuidance,
} from './types';

const DEFAULT_VOICE_GUIDANCE: VoiceGuidance = {
  suggested_rate: 0.92,
  suggested_pitch: 0.96,
  tone_hint: 'warm, steady, and unhurried',
  preferred_lang: 'en-GB',
  browser_speech_note: 'Uses browser SpeechSynthesis when available.',
};

export function App() {
  const [view, setView] = useState<AppView>('landing');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [profile, setProfile] = useState<MargaretProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memory, setMemory] = useState<SessionMemorySnapshot | null>(null);
  const [voiceGuidance, setVoiceGuidance] = useState<VoiceGuidance>(DEFAULT_VOICE_GUIDANCE);
  const [lastBehaviour, setLastBehaviour] = useState<BehaviourSignal | null>(null);
  const [engineMode, setEngineMode] = useState<string>('fallback_rule_based');
  const [engineNotice, setEngineNotice] = useState<string>('');
  const [distress, setDistress] = useState<DistressAssessment | null>(null);
  const [privacyWarning, setPrivacyWarning] = useState<string | null>(null);

  const [isStarting, setIsStarting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isResuming, setIsResuming] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);

  const [feedbackReport, setFeedbackReport] = useState<FeedbackReport | null>(null);
  const [finalTranscript, setFinalTranscript] = useState<ChatMessage[]>([]);

  const speech = useSpeechSynthesis();

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active) {
          setHealth(res);
          setHealthError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setHealthError(err instanceof Error ? err.message : 'Unable to reach backend API');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSendMessage = useCallback(
    async (text: string, mode: 'text' | 'voice' = 'text') => {
      if (!sessionId) return;
      setChatError(null);
      setIsSending(true);
      speech.stop();

      try {
        const res = await api.sendMessage(sessionId, text, mode);
        setMessages((prev) => {
          const next = [...prev, res.student_message];
          if (res.margaret_reply) {
            next.push(res.margaret_reply);
          } else if (res.distress.is_distressed && res.distress.supportive_message) {
            next.push({
              id: `sys-${Date.now()}`,
              role: 'system',
              content: res.distress.supportive_message,
              timestamp: new Date().toISOString(),
              turn_index: res.student_message.turn_index,
              emotional_state: 'paused',
            });
          }
          return next;
        });

        setMemory(res.memory);
        setVoiceGuidance(res.voice_guidance);
        setEngineMode(res.engine_mode);
        setEngineNotice(res.engine_notice);
        setPrivacyWarning(res.privacy_warning ?? null);

        if (res.behaviour) {
          setLastBehaviour(res.behaviour);
        }

        if (res.session_paused && res.distress.is_distressed) {
          setDistress(res.distress);
          return;
        }

        if (res.margaret_reply && speech.autoSpeak && speech.isSupported) {
          speech.speak(res.margaret_reply.content, res.voice_guidance);
        }
      } catch (err: unknown) {
        setChatError(
          err instanceof Error
            ? err.message
            : 'Could not send your message. Please try again.',
        );
      } finally {
        setIsSending(false);
      }
    },
    [sessionId, speech],
  );

  const mic = useSpeechRecognition(
    (transcript) => {
      void handleSendMessage(transcript, 'voice');
    },
    voiceGuidance.preferred_lang,
  );

  const handleStartSimulation = useCallback(async () => {
    setIsStarting(true);
    setStartError(null);
    setChatError(null);
    setDistress(null);
    setPrivacyWarning(null);
    setLastBehaviour(null);
    setFeedbackReport(null);
    speech.stop();

    try {
      const started = await api.startSession();
      setSessionId(started.session_id);
      setProfile(started.profile);
      setMessages([started.opening_message]);
      setMemory(started.memory);
      setVoiceGuidance(started.voice_guidance);
      setEngineMode(started.engine_mode);
      setEngineNotice(started.engine_notice);
      setView('simulation');

      if (speech.autoSpeak && speech.isSupported) {
        speech.speak(started.opening_message.content, started.voice_guidance);
      }
    } catch (err: unknown) {
      setStartError(
        err instanceof Error
          ? `${err.message}. Please ensure the FastAPI backend is running.`
          : 'Unable to start the simulation session.',
      );
    } finally {
      setIsStarting(false);
    }
  }, [speech]);

  const handlePauseRequest = useCallback(async () => {
    if (!sessionId) return;
    speech.stop();
    mic.stopListening();
    try {
      const state = await api.pauseSession(sessionId, 'Student paused for wellbeing or trainer support.');
      setMemory(state.memory);
      setMessages(state.messages);
      setDistress({
        is_distressed: true,
        trigger_type: 'explicit_pause',
        severity: 'moderate',
        supportive_message:
          "You've paused the simulation. Take all the time you need—you don't have to continue right now. Speak with your trainer if you'd like to talk through anything.",
        recommended_action: 'Take a short break or check in with your trainer.',
        can_resume: true,
        evidence: [],
      });
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : 'Could not pause session.');
    }
  }, [sessionId, speech, mic]);

  const handleResume = useCallback(async () => {
    if (!sessionId) return;
    setIsResuming(true);
    try {
      const state = await api.resumeSession(sessionId);
      setMemory(state.memory);
      setMessages(state.messages);
      setDistress(null);
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : 'Could not resume session.');
    } finally {
      setIsResuming(false);
    }
  }, [sessionId]);

  const handleEndSession = useCallback(async () => {
    if (!sessionId) return;
    setIsEnding(true);
    speech.stop();
    mic.stopListening();
    try {
      const ended = await api.endSession(sessionId);
      setFeedbackReport(ended.feedback);
      setFinalTranscript(ended.transcript);
      setDistress(null);
      setView('feedback');
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : 'Could not generate session feedback.');
    } finally {
      setIsEnding(false);
    }
  }, [sessionId, speech, mic]);

  const handleGoHome = useCallback(() => {
    speech.stop();
    mic.stopListening();
    setView('landing');
  }, [speech, mic]);

  return (
    <div className="min-h-screen bg-[#F8F6F1] text-[#1B2A4A]">
      <Navbar
        view={view}
        engineMode={view === 'simulation' ? engineMode : undefined}
        isPaused={memory?.is_paused ?? false}
        onGoHome={handleGoHome}
        onPauseRequest={view === 'simulation' ? () => void handlePauseRequest() : undefined}
        onEndSession={view === 'simulation' ? () => void handleEndSession() : undefined}
        isEnding={isEnding}
      />

      {view === 'landing' && (
        <LandingPage
          onStartSimulation={() => void handleStartSimulation()}
          isStarting={isStarting}
          startError={startError}
          health={health}
          healthError={healthError}
        />
      )}

      {view === 'simulation' && profile && memory && (
        <SimulationPage
          profile={profile}
          messages={messages}
          memory={memory}
          voiceGuidance={voiceGuidance}
          lastBehaviour={lastBehaviour}
          engineNotice={engineNotice}
          isSending={isSending}
          isPaused={memory.is_paused}
          isResuming={isResuming}
          distress={distress}
          privacyWarning={privacyWarning}
          error={chatError}
          speechSupported={speech.isSupported}
          isSpeaking={speech.isSpeaking}
          autoSpeak={speech.autoSpeak}
          selectedVoiceName={speech.selectedVoiceName}
          availableVoices={speech.availableVoices}
          rateMultiplier={speech.rateMultiplier}
          speechError={speech.error}
          micSupported={mic.isSupported}
          isListening={mic.isListening}
          interimTranscript={mic.interimTranscript}
          micError={mic.error}
          onSendMessage={handleSendMessage}
          onReplay={(text) => speech.speak(text, voiceGuidance)}
          onStartListening={mic.startListening}
          onStopListening={mic.stopListening}
          onToggleAutoSpeak={() => {
            if (speech.autoSpeak) {
              speech.stop();
            }
            speech.setAutoSpeak(!speech.autoSpeak);
          }}
          onStopSpeaking={speech.stop}
          onSelectVoice={speech.selectVoice}
          onChangeRate={speech.setRateMultiplier}
          onDismissMicError={mic.clearError}
          onResume={() => void handleResume()}
          onEndSession={() => void handleEndSession()}
        />
      )}

      {view === 'feedback' && feedbackReport && (
        <FeedbackPage
          report={feedbackReport}
          transcript={finalTranscript}
          onStartNewSession={() => void handleStartSimulation()}
          onReturnHome={handleGoHome}
        />
      )}
    </div>
  );
}

export default App;
