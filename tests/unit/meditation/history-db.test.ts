import { beforeEach, describe, expect, it } from "vitest";

import {
  listRecentSessions,
  resetHistoryStoreForTests,
  saveRecentSession,
  type MeditationSessionSummary,
} from "@/features/meditation/history-db";

function buildSummary(
  id: string,
  updatedAt: string,
): MeditationSessionSummary {
  return {
    id,
    createdAt: updatedAt,
    updatedAt,
    status: "ready",
    durationMinutes: 10,
    goal: "fall_asleep",
    tone: "soft",
    voiceStyle: "warm",
    scriptSummary: `summary-${id}`,
    coverStyle: "mist",
  };
}

beforeEach(() => {
  resetHistoryStoreForTests();
});

describe("history-db", () => {
  it("saves a finished session summary", async () => {
    await saveRecentSession(buildSummary("session-1", "2026-04-10T20:00:00.000Z"));

    await expect(listRecentSessions()).resolves.toEqual([
      expect.objectContaining({ id: "session-1" }),
    ]);
  });

  it("returns the most recent sessions first", async () => {
    await saveRecentSession(buildSummary("older", "2026-04-10T19:00:00.000Z"));
    await saveRecentSession(buildSummary("newer", "2026-04-10T20:00:00.000Z"));

    const sessions = await listRecentSessions();

    expect(sessions.map((session) => session.id)).toEqual(["newer", "older"]);
  });

  it("updates an existing session instead of duplicating it", async () => {
    await saveRecentSession(buildSummary("same-id", "2026-04-10T19:00:00.000Z"));
    await saveRecentSession(buildSummary("same-id", "2026-04-10T21:00:00.000Z"));

    const sessions = await listRecentSessions();

    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.updatedAt).toBe("2026-04-10T21:00:00.000Z");
  });

  it("caps history at the latest 10 items", async () => {
    for (let index = 0; index < 12; index += 1) {
      await saveRecentSession(
        buildSummary(
          `session-${index}`,
          `2026-04-10T20:${String(index).padStart(2, "0")}:00.000Z`,
        ),
      );
    }

    const sessions = await listRecentSessions();

    expect(sessions).toHaveLength(10);
    expect(sessions.at(-1)?.id).toBe("session-2");
  });
});
