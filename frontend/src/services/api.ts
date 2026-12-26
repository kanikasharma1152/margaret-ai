import type {
  ChatResponse,
  HealthResponse,
  SessionEndResponse,
  SessionStartResponse,
  SessionStateResponse,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

function buildUrl(path: string): string {
  return API_BASE ? `${API_BASE}${path}` : path;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(buildUrl(path), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body?.detail) {
        message = body.detail;
      }
    } catch {
      // Keep default status message when body isn't JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export const api = {
  health(): Promise<HealthResponse> {
    return requestJson<HealthResponse>('/api/health');
  },

  startSession(displayLabel?: string): Promise<SessionStartResponse> {
    return requestJson<SessionStartResponse>('/api/session/start', {
      method: 'POST',
      body: JSON.stringify(displayLabel ? { display_label: displayLabel } : {}),
    });
  },

  sendMessage(
    sessionId: string,
    message: string,
    inputMode: 'text' | 'voice' = 'text',
  ): Promise<ChatResponse> {
    return requestJson<ChatResponse>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        session_id: sessionId,
        message,
        input_mode: inputMode,
      }),
    });
  },

  pauseSession(sessionId: string, reason?: string): Promise<SessionStateResponse> {
    return requestJson<SessionStateResponse>('/api/session/pause', {
      method: 'POST',
      body: JSON.stringify({ session_id: sessionId, reason }),
    });
  },

  resumeSession(sessionId: string): Promise<SessionStateResponse> {
    return requestJson<SessionStateResponse>('/api/session/resume', {
      method: 'POST',
      body: JSON.stringify({ session_id: sessionId }),
    });
  },

  endSession(sessionId: string): Promise<SessionEndResponse> {
    return requestJson<SessionEndResponse>('/api/session/end', {
      method: 'POST',
      body: JSON.stringify({ session_id: sessionId }),
    });
  },
};
