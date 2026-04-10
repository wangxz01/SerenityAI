import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { createSessionInputSchema } from "@/features/meditation/model";
import { getSession } from "@/server/meditation/file-session-store";
import {
  processMediaGeneration,
  startScriptGeneration,
} from "@/server/meditation/session-orchestrator";

const input = createSessionInputSchema.parse({
  durationMinutes: 10,
  goal: "fall_asleep",
  tone: "soft",
  voiceStyle: "warm",
  speakingPace: "slow",
  visualMood: ["晨雾", "微光"],
  freePrompt: "像清晨一样柔和。",
});

beforeEach(async () => {
  process.env.GLM_MOCK_MODE = "1";
  process.env.GLM_MOCK_SCENARIO = "success";
  process.env.SERENITY_DATA_DIR = await mkdtemp(path.join(os.tmpdir(), "serenity-"));
});

describe("session orchestrator", () => {
  it("moves a new session to script_ready after script generation", async () => {
    const session = await startScriptGeneration(input);

    expect(session.status).toBe("script_ready");
    expect(session.scriptSummary).toContain("晨雾微光");
  });

  it("falls back to partial_ready when image generation fails but voice succeeds", async () => {
    process.env.GLM_MOCK_SCENARIO = "image_failure";

    const scriptReady = await startScriptGeneration(input);
    const session = await processMediaGeneration(scriptReady.id);

    expect(session.status).toBe("partial_ready");
    expect(session.audioUrl).toContain("data:audio/wav;base64");
    expect(session.imageUrls).toEqual([]);
    expect(session.retryableSteps).toContain("image");
  });

  it("keeps script content and allows voice retry when voice generation fails", async () => {
    process.env.GLM_MOCK_SCENARIO = "voice_failure";

    const scriptReady = await startScriptGeneration(input);
    const session = await processMediaGeneration(scriptReady.id);
    const persisted = await getSession(session.id);

    expect(session.status).toBe("failed");
    expect(session.errorStage).toBe("voice");
    expect(session.retryableSteps).toEqual(["voice"]);
    expect(persisted.scriptText).toContain("慢慢闭上眼睛");
  });

  it("uses fixture-backed mock responses in mock mode", async () => {
    const session = await startScriptGeneration(input);

    expect(session.scenePrompts).toEqual([
      "晨雾湖面",
      "暖灰微光",
      "低对比柔焦天空",
    ]);
  });
});
