import {
  type CreateSessionInput,
  type MeditationSession,
  retryableStepSchema,
  type RetryableStep,
} from "@/features/meditation/model";

async function readJson<T>(response: Response) {
  if (!response.ok) {
    throw new Error(`请求失败: ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function createSession(input: CreateSessionInput) {
  const response = await fetch("/api/sessions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  return readJson<{ id: string; status: string }>(response);
}

export async function fetchSession(id: string) {
  const response = await fetch(`/api/sessions/${id}`);
  return readJson<MeditationSession>(response);
}

export async function confirmSession(id: string) {
  const response = await fetch(`/api/sessions/${id}/confirm`, {
    method: "POST",
  });

  return readJson<{ id: string; status: string }>(response);
}

export async function retrySession(id: string, step: RetryableStep) {
  retryableStepSchema.parse(step);

  const response = await fetch(`/api/sessions/${id}/retry`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ step }),
  });

  return readJson<{ id: string; status: string }>(response);
}

