import { useCallback, useEffect, useRef, useState } from 'react';
import type { VoiceGuidance } from '../types';

function pickPreferredEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const preferredNames = [
    'serena',
    'martha',
    'kate',
    'libby',
    'sonia',
    'hazel',
    'susan',
    'zira',
    'aria',
    'jenny',
    'google uk english female',
    'microsoft libby',
    'microsoft hazel',
    'microsoft zira',
    'samantha',
  ];

  const enGbVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en-gb'));
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));

  for (const hint of preferredNames) {
    const match = enVoices.find((v) => v.name.toLowerCase().includes(hint));
    if (match) return match;
  }

  return enGbVoices[0] ?? enVoices[0] ?? voices[0];
}

export interface VoiceOption {
  name: string;
  lang: string;
}

export interface UseSpeechSynthesisResult {
  isSupported: boolean;
  isSpeaking: boolean;
  autoSpeak: boolean;
  selectedVoiceName: string | null;
  availableVoices: VoiceOption[];
  rateMultiplier: number;
  error: string | null;
  setAutoSpeak: (enabled: boolean) => void;
  selectVoice: (voiceName: string) => void;
  setRateMultiplier: (rate: number) => void;
  speak: (text: string, guidance?: VoiceGuidance) => void;
  stop: () => void;
}

export function useSpeechSynthesis(): UseSpeechSynthesisResult {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<VoiceOption[]>([]);
  const [rateMultiplier, setRateMultiplier] = useState(1.0);
  const [error, setError] = useState<string | null>(null);

  const voicesCacheRef = useRef<SpeechSynthesisVoice[]>([]);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      voicesCacheRef.current = voices;
      const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
      const displayList = (enVoices.length ? enVoices : voices).map((v) => ({
        name: v.name,
        lang: v.lang,
      }));
      setAvailableVoices(displayList);

      if (!voiceRef.current) {
        const chosen = pickPreferredEnglishVoice(voices);
        voiceRef.current = chosen;
        setSelectedVoiceName(chosen ? chosen.name : null);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const selectVoice = useCallback((voiceName: string) => {
    const match = voicesCacheRef.current.find((v) => v.name === voiceName) ?? null;
    voiceRef.current = match;
    setSelectedVoiceName(match ? match.name : null);
  }, []);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    activeUtteranceRef.current = null;
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback(
    (text: string, guidance?: VoiceGuidance) => {
      if (!isSupported) {
        setError('Voice playback is not supported in this browser.');
        return;
      }
      const trimmed = text.trim();
      if (!trimmed) return;

      // Always cancel previous utterance to guarantee zero overlapping audio.
      window.speechSynthesis.cancel();
      setError(null);

      const utterance = new window.SpeechSynthesisUtterance(trimmed);
      if (voiceRef.current) {
        utterance.voice = voiceRef.current;
        utterance.lang = voiceRef.current.lang;
      } else {
        utterance.lang = guidance?.preferred_lang ?? 'en-GB';
      }

      const baseRate = guidance?.suggested_rate ?? 0.92;
      utterance.rate = Math.max(0.65, Math.min(1.4, baseRate * rateMultiplier));
      utterance.pitch = guidance?.suggested_pitch ?? 0.96;

      utterance.onstart = () => {
        setIsSpeaking(true);
      };
      utterance.onend = () => {
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null;
        }
        setIsSpeaking(false);
      };
      utterance.onerror = (event) => {
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null;
        }
        setIsSpeaking(false);
        if (event.error !== 'interrupted' && event.error !== 'canceled') {
          setError('Audio playback could not complete. Margaret’s response is shown in text.');
        }
      };

      activeUtteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, rateMultiplier],
  );

  return {
    isSupported,
    isSpeaking,
    autoSpeak,
    selectedVoiceName,
    availableVoices,
    rateMultiplier,
    error,
    setAutoSpeak,
    selectVoice,
    setRateMultiplier,
    speak,
    stop,
  };
}
