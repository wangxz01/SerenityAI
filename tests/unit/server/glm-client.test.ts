import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CreateSessionInput } from "@/features/meditation/model";
import { createGlmClient } from "@/server/glm/client";

const input: CreateSessionInput = {
  durationMinutes: 10,
  goal: "fall_asleep",
  tone: "soft",
  voiceStyle: "warm",
  speakingPace: "slow",
  visualMood: ["晨雾", "微光"],
  freePrompt: "帮我做一段柔和的睡前冥想。",
};

describe("createGlmClient", () => {
  beforeEach(() => {
    process.env.GLM_API_KEY = "test-key";
    process.env.GLM_BASE_URL = "https://example.com";
    process.env.GLM_CHAT_MODEL = "glm-4-air";
    process.env.GLM_IMAGE_MODEL = "glm-image";
    process.env.GLM_VOICE_MODEL = "glm-tts";
    process.env.GLM_MOCK_MODE = "0";
    vi.spyOn(globalThis, "setTimeout").mockImplementation(
      ((handler: TimerHandler) => {
        if (typeof handler === "function") {
          handler();
        }

        return 0 as ReturnType<typeof setTimeout>;
      }) as typeof setTimeout,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete process.env.GLM_API_KEY;
    delete process.env.GLM_BASE_URL;
    delete process.env.GLM_CHAT_MODEL;
    delete process.env.GLM_IMAGE_MODEL;
    delete process.env.GLM_VOICE_MODEL;
    delete process.env.GLM_MOCK_MODE;
  });

  it("retries script generation after a transient 429 response", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(async () =>
        new Response(JSON.stringify({ error: { message: "rate limit" } }), {
          status: 429,
          headers: {
            "Content-Type": "application/json",
          },
        }),
      )
      .mockImplementationOnce(async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    scriptText: "闭上眼睛，慢慢呼吸。",
                    scriptSummary: "一段简短的睡前冥想。",
                    openingExcerpt: "闭上眼睛，慢慢呼吸。",
                    scenePrompts: ["晨雾湖面", "暖灰微光", "柔焦天空"],
                    dominantMood: "安静",
                    coverStyle: "mist",
                  }),
                },
              },
            ],
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
            },
          },
        ),
      );

    vi.stubGlobal("fetch", fetchMock);

    const promise = createGlmClient().generateScript(input);

    await expect(promise).resolves.toMatchObject({
      scriptSummary: "一段简短的睡前冥想。",
      dominantMood: "安静",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("surfaces a readable error after repeated 429 responses", async () => {
    const fetchMock = vi.fn().mockImplementation(async () =>
      new Response(JSON.stringify({ error: { message: "quota exceeded" } }), {
        status: 429,
        headers: {
          "Content-Type": "application/json",
        },
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    const promise = createGlmClient()
      .generateScript(input)
      .catch((error: unknown) => {
        throw error;
      });

    await expect(promise).rejects.toThrow("quota exceeded");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
