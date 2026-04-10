import { describe, expect, it } from "vitest";

import { createDraftSession, createSessionInputSchema } from "@/features/meditation/model";

describe("createSessionInputSchema", () => {
  it("parses valid wizard input", () => {
    const result = createSessionInputSchema.parse({
      durationMinutes: 10,
      goal: "fall_asleep",
      tone: "soft",
      voiceStyle: "warm",
      speakingPace: "slow",
      visualMood: ["晨雾", "微光"],
      freePrompt: "像清晨的薄雾一样慢慢放松。",
    });

    expect(result.durationMinutes).toBe(10);
    expect(result.visualMood).toEqual(["晨雾", "微光"]);
  });

  it("rejects duration below the minimum", () => {
    expect(() =>
      createSessionInputSchema.parse({
        durationMinutes: 4,
        goal: "fall_asleep",
        tone: "soft",
        voiceStyle: "warm",
        speakingPace: "slow",
        visualMood: ["晨雾"],
      }),
    ).toThrow();
  });

  it("creates a draft session with generated metadata", () => {
    const session = createDraftSession(
      createSessionInputSchema.parse({
        durationMinutes: 15,
        goal: "ease_tension",
        tone: "grounding",
        voiceStyle: "deep",
        speakingPace: "very_slow",
        visualMood: ["薄雾", "暖灰"],
      }),
    );

    expect(session.status).toBe("draft");
    expect(session.id).toBeTruthy();
    expect(session.scriptText).toBe("");
  });
});

