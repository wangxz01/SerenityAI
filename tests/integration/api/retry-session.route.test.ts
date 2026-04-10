import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { POST as createSessionRoute } from "@/app/api/sessions/route";
import { POST as retrySessionRoute } from "@/app/api/sessions/[id]/retry/route";
import { processMediaGeneration } from "@/server/meditation/session-orchestrator";

beforeEach(async () => {
  process.env.GLM_MOCK_MODE = "1";
  process.env.GLM_MOCK_SCENARIO = "success";
  process.env.SERENITY_DATA_DIR = await mkdtemp(path.join(os.tmpdir(), "serenity-api-"));
});

describe("retry session route", () => {
  it("supports voice retry", async () => {
    const createResponse = await createSessionRoute(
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
    const created = (await createResponse.json()) as { id: string };

    process.env.GLM_MOCK_SCENARIO = "voice_failure";
    await processMediaGeneration(created.id);

    process.env.GLM_MOCK_SCENARIO = "success";
    const response = await retrySessionRoute(
      new Request(`http://localhost/api/sessions/${created.id}/retry`, {
        method: "POST",
        body: JSON.stringify({ step: "voice" }),
      }),
      {
        params: { id: created.id },
      },
    );

    expect(response.status).toBe(202);
    await expect(response.json()).resolves.toMatchObject({
      id: created.id,
      status: "ready",
    });
  });

  it("rejects unknown steps", async () => {
    const createResponse = await createSessionRoute(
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
    const created = (await createResponse.json()) as { id: string };

    const response = await retrySessionRoute(
      new Request(`http://localhost/api/sessions/${created.id}/retry`, {
        method: "POST",
        body: JSON.stringify({ step: "unknown" }),
      }),
      {
        params: { id: created.id },
      },
    );

    expect(response.status).toBe(400);
  });
});
