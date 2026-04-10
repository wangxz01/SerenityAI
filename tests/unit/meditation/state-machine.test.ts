import { describe, expect, it } from "vitest";

import { createDraftSession, createSessionInputSchema } from "@/features/meditation/model";
import {
  canEnterPlayer,
  canRetryStep,
  canTransition,
  markImageFallback,
  markScriptReady,
  markVoiceFailure,
  startMediaGeneration,
} from "@/features/meditation/state-machine";

function makeSession() {
  return createDraftSession(
    createSessionInputSchema.parse({
      durationMinutes: 12,
      goal: "fall_asleep",
      tone: "soft",
      voiceStyle: "warm",
      speakingPace: "slow",
      visualMood: ["晨雾", "月光"],
    }),
  );
}

describe("meditation state machine", () => {
  it("allows script_ready to transition to generating_media", () => {
    const session = markScriptReady(makeSession(), {
      scriptText: "闭上眼睛，慢慢呼吸。",
      scriptSummary: "一段柔和的睡前放松冥想。",
      openingExcerpt: "先把注意力带回呼吸。",
      scenePrompts: ["雾中的湖面"],
      dominantMood: "安静",
      coverStyle: "mist",
    });

    expect(canTransition(session.status, "generating_media")).toBe(true);
    expect(startMediaGeneration(session).status).toBe("generating_media");
  });

  it("keeps voice-failed sessions retryable but non-playable", () => {
    const failed = markVoiceFailure(makeSession());

    expect(canRetryStep(failed, "voice")).toBe(true);
    expect(canEnterPlayer(failed)).toBe(false);
  });

  it("treats image fallback as partial_ready and playable", () => {
    const session = markScriptReady(makeSession(), {
      scriptText: "让肩膀慢慢放松。",
      scriptSummary: "身体扫描放松。",
      openingExcerpt: "先感受肩膀和手臂。",
      scenePrompts: ["暖灰雾气"],
      dominantMood: "沉静",
      coverStyle: "mist",
    });

    const fallback = markImageFallback(session, {
      audioUrl: "https://example.com/audio.wav",
      captions: [
        {
          id: "cue-1",
          text: "让肩膀慢慢放松。",
          startMs: 0,
          endMs: 3000,
        },
      ],
    });

    expect(fallback.status).toBe("partial_ready");
    expect(canEnterPlayer(fallback)).toBe(true);
    expect(canRetryStep(fallback, "image")).toBe(true);
  });
});

