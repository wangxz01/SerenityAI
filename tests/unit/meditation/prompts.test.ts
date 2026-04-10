import { describe, expect, it } from "vitest";

import {
  createDraftSession,
  createSessionInputSchema,
} from "@/features/meditation/model";
import { buildImagePrompt, buildScriptPrompt } from "@/features/meditation/prompts";

describe("meditation prompts", () => {
  it("includes goal, tone, and freeform direction in the script prompt", () => {
    const prompt = buildScriptPrompt(
      createSessionInputSchema.parse({
        durationMinutes: 10,
        goal: "fall_asleep",
        tone: "airy",
        voiceStyle: "warm",
        speakingPace: "very_slow",
        visualMood: ["薄雾", "微光"],
        freePrompt: "像天快亮之前的柔雾一样。",
      }),
    );

    expect(prompt).toContain("帮助用户自然入睡");
    expect(prompt).toContain("轻盈、朦胧、像晨雾包裹");
    expect(prompt).toContain("像天快亮之前的柔雾一样");
  });

  it("builds an image prompt from scene prompts and style guardrails", () => {
    const session = {
      ...createDraftSession(
        createSessionInputSchema.parse({
          durationMinutes: 8,
          goal: "ease_tension",
          tone: "soft",
          voiceStyle: "neutral",
          speakingPace: "slow",
          visualMood: ["柔焦", "暖灰"],
        }),
      ),
      scenePrompts: ["晨雾湖面", "朦胧微光"],
      dominantMood: "轻柔",
    };

    const prompt = buildImagePrompt(session);

    expect(prompt).toContain("晨雾微光");
    expect(prompt).toContain("晨雾湖面");
    expect(prompt).toContain("不要文字");
  });
});

