import { readFile } from "node:fs/promises";
import path from "node:path";

import type { CreateSessionInput, MeditationSession } from "@/features/meditation/model";
import type { GeneratedScript, GlmClient } from "@/server/glm/client";

const fixtureDir = path.join(process.cwd(), "tests", "fixtures", "glm");

async function readFixture<T>(filename: string) {
  const raw = await readFile(path.join(fixtureDir, filename), "utf8");
  return JSON.parse(raw) as T;
}

function resolveScenario(source: string | undefined, retryableSteps: string[] = []) {
  const text = source ?? "";

  if (text.includes("__mock_image_failure__") && !retryableSteps.includes("image")) {
    return "image_failure";
  }

  if (text.includes("__mock_voice_failure__") && !retryableSteps.includes("voice")) {
    return "voice_failure";
  }

  return process.env.GLM_MOCK_SCENARIO ?? "success";
}

export function createMockGlmClient(): GlmClient {
  return {
    async generateScript(_input: CreateSessionInput) {
      return readFixture<GeneratedScript>("script-response.json");
    },

    async generateImages(session: MeditationSession) {
      if (resolveScenario(session.freePrompt, session.retryableSteps) === "image_failure") {
        throw new Error("mock image failure");
      }

      const fixture = await readFixture<{ data: Array<{ url: string }> }>("image-response.json");
      return fixture.data.map((item) => item.url);
    },

    async generateVoice(session: MeditationSession) {
      if (resolveScenario(session.freePrompt, session.retryableSteps) === "voice_failure") {
        throw new Error("mock voice failure");
      }

      const fixture = await readFixture<{ audioUrl: string }>("voice-response.json");
      return fixture;
    },
  };
}
