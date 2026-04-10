import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { POST as createSessionRoute } from "@/app/api/sessions/route";

beforeEach(async () => {
  process.env.GLM_MOCK_MODE = "1";
  process.env.GLM_MOCK_SCENARIO = "success";
  process.env.SERENITY_DATA_DIR = await mkdtemp(path.join(os.tmpdir(), "serenity-api-"));
});

describe("POST /api/sessions", () => {
  it("returns 202 with an id and status", async () => {
    const response = await createSessionRoute(
      new Request("http://localhost/api/sessions", {
        method: "POST",
        body: JSON.stringify({
          durationMinutes: 10,
          goal: "fall_asleep",
          tone: "soft",
          voiceStyle: "warm",
          speakingPace: "slow",
          visualMood: ["晨雾", "微光"],
        }),
      }),
    );

    expect(response.status).toBe(202);
    await expect(response.json()).resolves.toMatchObject({
      id: expect.any(String),
      status: "script_ready",
    });
  });
});

