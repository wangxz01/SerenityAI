import type {
  MeditationSession,
  RetryableStep,
  SessionStatus,
} from "@/features/meditation/model";

const playableStatuses = new Set<SessionStatus>(["ready", "partial_ready"]);

function withUpdatedTime(session: MeditationSession, patch: Partial<MeditationSession>) {
  return {
    ...session,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
}

export function canEnterPlayer(session: MeditationSession) {
  return Boolean(session.audioUrl) && playableStatuses.has(session.status);
}

export function canTransition(from: SessionStatus, to: SessionStatus) {
  const transitions: Record<SessionStatus, SessionStatus[]> = {
    draft: ["generating_script"],
    generating_script: ["script_ready", "failed"],
    script_ready: ["generating_media", "failed"],
    generating_media: ["ready", "partial_ready", "failed"],
    ready: [],
    partial_ready: [],
    failed: ["generating_script", "generating_media"],
  };

  return transitions[from].includes(to);
}

export function canRetryStep(session: MeditationSession, step: RetryableStep) {
  return session.retryableSteps.includes(step);
}

export function startScriptGeneration(session: MeditationSession) {
  return withUpdatedTime(session, {
    status: "generating_script",
    errorStage: null,
    errorMessage: "",
    retryableSteps: [],
  });
}

export function markScriptReady(
  session: MeditationSession,
  payload: Pick<
    MeditationSession,
    "scriptText" | "scriptSummary" | "openingExcerpt" | "scenePrompts" | "dominantMood" | "coverStyle"
  >,
) {
  return withUpdatedTime(session, {
    ...payload,
    status: "script_ready",
    errorStage: null,
    errorMessage: "",
    retryableSteps: [],
  });
}

export function startMediaGeneration(session: MeditationSession) {
  return withUpdatedTime(session, {
    status: "generating_media",
    errorStage: null,
    errorMessage: "",
    retryableSteps: [],
  });
}

export function markReady(
  session: MeditationSession,
  payload: Pick<MeditationSession, "audioUrl" | "imageUrls" | "captions">,
) {
  return withUpdatedTime(session, {
    ...payload,
    status: "ready",
    errorStage: null,
    errorMessage: "",
    retryableSteps: [],
  });
}

export function markImageFallback(
  session: MeditationSession,
  payload: Pick<MeditationSession, "audioUrl" | "captions"> & {
    errorMessage?: string;
  },
) {
  return withUpdatedTime(session, {
    imageUrls: [],
    audioUrl: payload.audioUrl,
    captions: payload.captions,
    status: "partial_ready",
    errorStage: "image",
    errorMessage: payload.errorMessage ?? "视觉生成失败，已切换到柔雾背景。",
    retryableSteps: ["image"],
  });
}

export function markVoiceFailure(
  session: MeditationSession,
  errorMessage = "旁白生成失败，请稍后重试。",
  imageUrls: string[] = session.imageUrls,
) {
  return withUpdatedTime(session, {
    status: "failed",
    errorStage: "voice",
    errorMessage,
    retryableSteps: ["voice"],
    audioUrl: "",
    imageUrls,
  });
}

export function markScriptFailure(
  session: MeditationSession,
  errorMessage = "脚本生成失败，请重新生成。",
) {
  return withUpdatedTime(session, {
    status: "failed",
    errorStage: "script",
    errorMessage,
    retryableSteps: ["script"],
  });
}
