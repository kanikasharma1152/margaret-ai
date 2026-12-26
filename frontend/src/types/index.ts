export type BehaviourType = 'respectful' | 'neutral' | 'rushed' | 'forceful';

export type EmotionalState =
  | 'calm'
  | 'hesitant'
  | 'anxious'
  | 'warm'
  | 'guarded'
  | 'uncomfortable'
  | 'resistant'
  | 'reassured'
  | 'paused';

export type RoleType = 'student' | 'margaret' | 'system';

export type DistressTriggerType = 'none' | 'explicit_pause' | 'contextual_distress';

export interface ChatMessage {
  id: string;
  role: RoleType;
  content: string;
  timestamp: string;
  turn_index: number;
  behaviour_tag?: BehaviourType | null;
  emotional_state?: EmotionalState | null;
}

export interface MargaretProfile {
  name: string;
  preferred_name: string;
  age: number;
  is_fictional: boolean;
  background: string;
  current_situation: string;
  core_values: string[];
  comfort_notes: string[];
}

export interface RapportPoint {
  turn_index: number;
  comfort_level: number;
  trust_level: number;
  behaviour_tag?: BehaviourType | null;
  emotional_state: EmotionalState;
}

export interface SessionMemorySnapshot {
  emotional_state: EmotionalState;
  comfort_level: number;
  trust_level: number;
  stated_concerns: string[];
  acknowledged_concerns: string[];
  student_offers: string[];
  preferences_shared: string[];
  discussed_topics: string[];
  repeat_student_questions: number;
  margaret_refusals: number;
  refusal_respected: boolean;
  is_paused: boolean;
  pause_reason?: string | null;
  escalated_to_trainer: boolean;
  rapport_history?: RapportPoint[];
}

export interface BehaviourSignal {
  classification: BehaviourType;
  confidence: 'low' | 'medium' | 'high';
  indicators: string[];
  context_note: string;
  coach_tip?: string;
  turn_index: number;
}

export interface DistressAssessment {
  is_distressed: boolean;
  trigger_type: DistressTriggerType;
  severity: 'none' | 'moderate' | 'high';
  supportive_message: string;
  recommended_action: string;
  can_resume: boolean;
  evidence: string[];
}

export interface VoiceGuidance {
  suggested_rate: number;
  suggested_pitch: number;
  tone_hint: string;
  preferred_lang: string;
  browser_speech_note: string;
}

export interface SessionStartResponse {
  session_id: string;
  profile: MargaretProfile;
  opening_message: ChatMessage;
  memory: SessionMemorySnapshot;
  voice_guidance: VoiceGuidance;
  engine_mode: string;
  engine_notice: string;
  privacy_notice: string;
}

export interface ChatResponse {
  session_id: string;
  student_message: ChatMessage;
  margaret_reply: ChatMessage | null;
  behaviour: BehaviourSignal | null;
  distress: DistressAssessment;
  memory: SessionMemorySnapshot;
  voice_guidance: VoiceGuidance;
  engine_mode: string;
  engine_notice: string;
  privacy_warning?: string | null;
  session_paused: boolean;
}

export interface SessionStateResponse {
  session_id: string;
  ended: boolean;
  messages: ChatMessage[];
  memory: SessionMemorySnapshot;
  behaviour_history: BehaviourSignal[];
  engine_mode: string;
}

export interface CategoryAssessment {
  category: string;
  rating: 'Strong' | 'Developing' | 'Needs Attention' | 'Insufficient Evidence';
  summary: string;
  evidence_quotes: string[];
  strengths: string[];
  improvements: string[];
  uncertainty_note?: string | null;
}

export interface FeedbackReport {
  session_id: string;
  overall_summary: string;
  engine_mode: string;
  total_student_turns: number;
  respectful_turns: number;
  neutral_turns: number;
  rushed_turns: number;
  forceful_turns: number;
  paused_or_escalated: boolean;
  refusal_respected: boolean;
  stated_concerns_count: number;
  acknowledged_concerns_count: number;
  outcome_note: string;
  categories: CategoryAssessment[];
  rapport_history?: RapportPoint[];
  key_takeaways: string[];
  disclaimer: string;
  generated_at: string;
}

export interface SessionEndResponse {
  session_id: string;
  feedback: FeedbackReport;
  transcript: ChatMessage[];
}

export interface HealthResponse {
  status: 'ok';
  app_name: string;
  version: string;
  configured_provider: string;
  active_provider: string;
  fallback_available: boolean;
  active_sessions: number;
  message: string;
}

export type AppView = 'landing' | 'simulation' | 'feedback';
