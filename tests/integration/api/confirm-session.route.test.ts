import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { POST as createSessionRoute } from "@/app/api/sessions/route";
import { GET as getSessionRoute } from "@/app/api/sessions/[id]/route";
import { POST as confirmSessionRoute } from "@/app/api/sessions/[id]/confirm/route";

beforeEach(async () => {
  process.env.GLM_MOCK_MODE = "1";
  process.env.GLM_MOCK_SCENARIO = "success";
  process.env.SERENITY_DATA_DIR = await mkdtemp(path.join(os.tmpdir(), "serenity-api-"));
});

describe("confirm session route", () => {
  it("returns the latest persisted session snapshot", async () => {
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

    const response = await getSessionRoute(new Request(`http://localhost/api/sessions/${created.id}`), {
      params: { id: created.id },
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      id: created.id,
      status: "script_ready",
    });
  });

  it("starts media generation only from script_ready", async () => {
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

    const response = await confirmSessionRoute(
      new Request(`http://localhost/api/sessions/${created.id}/confirm`, { method: "POST" }),
      {
        params: { id: created.id },
      },
    );

    expect(response.status).toBe(202);
    await expect(response.json()).resolves.toMatchObject({
      id: created.id,
      status: "generating_media",
    });
  });
});

