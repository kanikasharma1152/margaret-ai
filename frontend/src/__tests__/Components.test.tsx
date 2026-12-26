import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { VoiceControls } from '../components/VoiceControls';
import { SafetyAlert } from '../components/SafetyAlert';
import { FeedbackPage } from '../pages/FeedbackPage';

describe('VoiceControls', () => {
  it('honestly informs users when speech recognition is unsupported', () => {
    render(
      <VoiceControls
        micSupported={false}
        isListening={false}
        interimTranscript=""
        micError={null}
        speechSupported={false}
        isSpeaking={false}
        autoSpeak={true}
        selectedVoiceName={null}
        speechError={null}
        onStartListening={vi.fn()}
        onStopListening={vi.fn()}
        onToggleAutoSpeak={vi.fn()}
        onStopSpeaking={vi.fn()}
        onDismissMicError={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Voice Input Unavailable/i })).toBeDisabled();
    expect(screen.getByText(/does not support Web Speech recognition/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Audio Unavailable/i })).toBeDisabled();
  });

  it('calls start/stop callbacks when listening toggles', async () => {
    const onStop = vi.fn();
    const user = userEvent.setup();

    render(
      <VoiceControls
        micSupported={true}
        isListening={true}
        interimTranscript="hello margaret"
        micError={null}
        speechSupported={true}
        isSpeaking={true}
        autoSpeak={true}
        selectedVoiceName="Google UK English Female"
        speechError={null}
        onStartListening={vi.fn()}
        onStopListening={onStop}
        onToggleAutoSpeak={vi.fn()}
        onStopSpeaking={vi.fn()}
        onDismissMicError={vi.fn()}
      />,
    );

    expect(screen.getByText(/hello margaret/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Stop Listening/i }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });
});

describe('SafetyAlert & FeedbackPage', () => {
  it('supports resuming or ending a paused session', async () => {
    const onResume = vi.fn();
    const onEnd = vi.fn();
    const user = userEvent.setup();

    render(
      <SafetyAlert
        distress={{
          is_distressed: true,
          trigger_type: 'explicit_pause',
          severity: 'moderate',
          supportive_message: 'Let us pause and speak with your trainer.',
          recommended_action: 'Check in with your trainer.',
          can_resume: true,
          evidence: ['pause'],
        }}
        onResume={onResume}
        onEndSession={onEnd}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Resume When Ready/i }));
    await user.click(screen.getByRole('button', { name: /End Session/i }));
    expect(onResume).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('renders expandable transcript in FeedbackPage', async () => {
    const user = userEvent.setup();
    render(
      <FeedbackPage
        report={{
          session_id: 's1',
          overall_summary: 'Positive session.',
          engine_mode: 'fallback_rule_based',
          total_student_turns: 1,
          respectful_turns: 1,
          neutral_turns: 0,
          rushed_turns: 0,
          forceful_turns: 0,
          paused_or_escalated: false,
          refusal_respected: true,
          stated_concerns_count: 1,
          acknowledged_concerns_count: 1,
          outcome_note: 'Respecting refusal is evaluated positively.',
          categories: [],
          key_takeaways: ['Continue leading with choice.'],
          disclaimer: 'Training feedback only.',
          generated_at: new Date().toISOString(),
        }}
        transcript={[
          {
            id: 't1',
            role: 'student',
            content: 'That is completely okay, Margaret.',
            timestamp: new Date().toISOString(),
            turn_index: 1,
            behaviour_tag: 'respectful',
          },
        ]}
        onStartNewSession={vi.fn()}
        onReturnHome={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Full Session Transcript/i }));
    expect(screen.getByText(/That is completely okay, Margaret\./i)).toBeInTheDocument();
  });
});
