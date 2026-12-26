import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

const mockProfile = {
  name: 'Margaret Holloway',
  preferred_name: 'Margaret',
  age: 82,
  is_fictional: true,
  background: 'Retired village florist who loves Earl Grey tea.',
  current_situation: 'Sitting comfortably in her armchair.',
  core_values: ['Independence and personal choice', 'Privacy and modesty'],
  comfort_notes: ['Responds warmly to gentle pacing.'],
};

const mockMemory = {
  emotional_state: 'calm' as const,
  comfort_level: 58,
  trust_level: 55,
  stated_concerns: [],
  acknowledged_concerns: [],
  student_offers: [],
  preferences_shared: [],
  discussed_topics: [],
  repeat_student_questions: 0,
  margaret_refusals: 0,
  refusal_respected: false,
  is_paused: false,
  pause_reason: null,
  escalated_to_trainer: false,
};

const mockVoice = {
  suggested_rate: 0.92,
  suggested_pitch: 0.96,
  tone_hint: 'warm, steady, and unhurried',
  preferred_lang: 'en-GB',
  browser_speech_note: 'Browser speech note',
};

describe('Margaret AI full frontend user journey', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders landing page, starts session, chats, handles distress pause, and displays feedback', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);

      if (url.endsWith('/api/health')) {
        return new Response(
          JSON.stringify({
            status: 'ok',
            app_name: 'Margaret AI API',
            version: '1.0.0',
            configured_provider: 'fallback',
            active_provider: 'fallback',
            fallback_available: true,
            active_sessions: 0,
            message: 'Healthy',
          }),
          { status: 200 },
        );
      }

      if (url.endsWith('/api/session/start')) {
        return new Response(
          JSON.stringify({
            session_id: 'session-abc-123',
            profile: mockProfile,
            opening_message: {
              id: 'm1',
              role: 'margaret',
              content: 'Oh, good morning, dear. How are you today?',
              timestamp: new Date().toISOString(),
              turn_index: 0,
              emotional_state: 'calm',
            },
            memory: mockMemory,
            voice_guidance: mockVoice,
            engine_mode: 'fallback_rule_based',
            engine_notice: 'Running honestly in local rule-based fallback mode.',
            privacy_notice: 'Margaret is fictional.',
          }),
          { status: 201 },
        );
      }

      if (url.endsWith('/api/chat')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { message: string };
        if (body.message.toLowerCase().includes('overwhelmed')) {
          return new Response(
            JSON.stringify({
              session_id: 'session-abc-123',
              student_message: {
                id: 's2',
                role: 'student',
                content: body.message,
                timestamp: new Date().toISOString(),
                turn_index: 2,
              },
              margaret_reply: null,
              behaviour: null,
              distress: {
                is_distressed: true,
                trigger_type: 'contextual_distress',
                severity: 'high',
                supportive_message:
                  "I'm sorry you're feeling overwhelmed. Let's pause the simulation. Please speak with your trainer for support.",
                recommended_action: 'Please speak with your human trainer.',
                can_resume: true,
                evidence: ['overwhelmed'],
              },
              memory: { ...mockMemory, emotional_state: 'paused', is_paused: true, escalated_to_trainer: true },
              voice_guidance: { ...mockVoice, tone_hint: 'simulation paused' },
              engine_mode: 'fallback_rule_based',
              engine_notice: 'Running honestly in local rule-based fallback mode.',
              session_paused: true,
            }),
            { status: 200 },
          );
        }

        return new Response(
          JSON.stringify({
            session_id: 'session-abc-123',
            student_message: {
              id: 's1',
              role: 'student',
              content: body.message,
              timestamp: new Date().toISOString(),
              turn_index: 1,
              behaviour_tag: 'respectful',
            },
            margaret_reply: {
              id: 'm2',
              role: 'margaret',
              content: "Oh, hello dear. I'm doing quite alright, thank you.",
              timestamp: new Date().toISOString(),
              turn_index: 1,
              emotional_state: 'warm',
            },
            behaviour: {
              classification: 'respectful',
              confidence: 'high',
              indicators: ['open-ended question'],
              context_note: 'Patient communication detected.',
              turn_index: 1,
            },
            distress: {
              is_distressed: false,
              trigger_type: 'none',
              severity: 'none',
              supportive_message: '',
              recommended_action: '',
              can_resume: true,
              evidence: [],
            },
            memory: { ...mockMemory, emotional_state: 'warm', trust_level: 65, comfort_level: 66 },
            voice_guidance: mockVoice,
            engine_mode: 'fallback_rule_based',
            engine_notice: 'Running honestly in local rule-based fallback mode.',
            session_paused: false,
          }),
          { status: 200 },
        );
      }

      if (url.endsWith('/api/session/end')) {
        return new Response(
          JSON.stringify({
            session_id: 'session-abc-123',
            transcript: [
              {
                id: 's1',
                role: 'student',
                content: 'Hello Margaret, how are you feeling today?',
                timestamp: new Date().toISOString(),
                turn_index: 1,
                behaviour_tag: 'respectful',
              },
            ],
            feedback: {
              session_id: 'session-abc-123',
              overall_summary: 'Across 2 student turn(s), 1 showed respectful communication.',
              engine_mode: 'fallback_rule_based',
              total_student_turns: 2,
              respectful_turns: 1,
              neutral_turns: 0,
              rushed_turns: 0,
              forceful_turns: 0,
              paused_or_escalated: true,
              refusal_respected: false,
              stated_concerns_count: 0,
              acknowledged_concerns_count: 0,
              outcome_note:
                'Evaluation measures communication, empathy, active listening, consent, and dignity—NOT whether Margaret agreed to take a shower.',
              categories: [
                {
                  category: 'Communication',
                  rating: 'Strong',
                  summary: 'Warm opening question.',
                  evidence_quotes: ['Hello Margaret, how are you feeling today?'],
                  strengths: ['Used an open-ended question.'],
                  improvements: ['Keep pacing unhurried.'],
                  uncertainty_note: 'Brief session.',
                },
              ],
              key_takeaways: ['Pause whenever you need support.'],
              disclaimer: 'Training simulation feedback only.',
              generated_at: new Date().toISOString(),
            },
          }),
          { status: 200 },
        );
      }

      return new Response(JSON.stringify({ detail: 'Unexpected endpoint' }), { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(<App />);

    // Landing page visible with privacy notice and start button
    expect(screen.getByText(/Privacy & Fictional-Data Notice/i)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText(/local rule-based engine active/i)).toBeInTheDocument(),
    );

    // Start simulation
    await user.click(screen.getByRole('button', { name: /Start Simulation/i }));
    await waitFor(() =>
      expect(screen.getByText(/Margaret Holloway/i)).toBeInTheDocument(),
    );
    expect(screen.getByText(/Oh, good morning, dear/i)).toBeInTheDocument();

    // Send respectful message
    const input = screen.getByLabelText(/Your message to Margaret/i);
    await user.type(input, 'Hello Margaret, how are you feeling today?');
    await user.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() =>
      expect(screen.getByText(/I'm doing quite alright, thank you/i)).toBeInTheDocument(),
    );
    expect(screen.getByText('Respectful')).toBeInTheDocument();

    // Trigger contextual distress pause
    await user.type(input, "I'm feeling really overwhelmed right now");
    await user.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() =>
      expect(screen.getByRole('dialog')).toBeInTheDocument(),
    );
    expect(screen.getByText(/Simulation Paused for Your Wellbeing/i)).toBeInTheDocument();

    // End session from safety alert dialog
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /End Session/i }));

    await waitFor(() =>
      expect(screen.getByText(/Your Communication Assessment/i)).toBeInTheDocument(),
    );
    expect(screen.getByText(/Hello Margaret, how are you feeling today\?/i)).toBeInTheDocument();
    expect(screen.getByText(/never penalized/i)).toBeInTheDocument();
  });
});
