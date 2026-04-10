import { Buffer } from "node:buffer";

import type { CreateSessionInput, MeditationSession } from "@/features/meditation/model";
import { buildImagePrompt, buildScriptPrompt } from "@/features/meditation/prompts";
import { getEnv } from "@/server/env";
import { createMockGlmClient } from "@/server/glm/mock-client";

export type GeneratedScript = {
  scriptText: string;
  scriptSummary: string;
  openingExcerpt: string;
  scenePrompts: string[];
  dominantMood: string;
  coverStyle: string;
};

export interface GlmClient {
  generateScript(input: CreateSessionInput): Promise<GeneratedScript>;
  generateImages(session: MeditationSession): Promise<string[]>;
  generateVoice(session: MeditationSession): Promise<{ audioUrl: string }>;
}

const voiceMap = {
  warm: "tongtong",
  neutral: "chuichui",
  deep: "xiaochen",
} as const;

const retryableStatuses = new Set([429, 500, 502, 503, 504]);
const retryDelaysMs = [800, 1600];

function ensureApiKey() {
  const env = getEnv();

  if (!env.GLM_API_KEY) {
    throw new Error("缺少 GLM_API_KEY。");
  }

  return env.GLM_API_KEY;
}

function wait(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function readResponseDetail(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const payload = (await response.json().catch(() => null)) as
      | {
          error?: {
            message?: string;
          };
          message?: string;
          msg?: string;
        }
      | null;

    return payload?.error?.message ?? payload?.message ?? payload?.msg ?? "";
  }

  return (await response.text().catch(() => "")).trim();
}

function formatRequestError(prefix: string, status: number, detail: string) {
  const normalized = detail.trim();

  if (status === 429) {
    return `${prefix}: 429 请求过于频繁或额度受限${normalized ? `，${normalized}` : "。"}`
      .replace(":", "");
  }

  return `${prefix}: ${status}${normalized ? ` ${normalized}` : ""}`;
}

async function fetchWithRetry(url: string, init: RequestInit, errorPrefix: string) {
  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
    const response = await fetch(url, init);

    if (response.ok) {
      return response;
    }

    const detail = await readResponseDetail(response);

    if (retryableStatuses.has(response.status) && attempt < retryDelaysMs.length) {
      await wait(retryDelaysMs[attempt]);
      continue;
    }

    throw new Error(formatRequestError(errorPrefix, response.status, detail || response.statusText));
  }

  throw new Error(`${errorPrefix}失败。`);
}

async function postJson<T>(path: string, body: unknown) {
  const env = getEnv();
  const response = await fetchWithRetry(
    `${env.GLM_BASE_URL}${path}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ensureApiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    "GLM 请求失败",
  );

  return (await response.json()) as T;
}

async function postAudio(path: string, body: unknown) {
  const env = getEnv();
  const response = await fetchWithRetry(
    `${env.GLM_BASE_URL}${path}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ensureApiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    "GLM 音频请求失败",
  );

  return response.arrayBuffer();
}

function extractJsonBlock(text: string) {
  const codeFenceMatch = text.match(/```json\s*([\s\S]+?)```/u);
  const raw = codeFenceMatch?.[1] ?? text;

  return JSON.parse(raw) as GeneratedScript;
}

function trimForSpeech(scriptText: string) {
  return scriptText.slice(0, 1000);
}

export function createGlmClient(): GlmClient {
  const env = getEnv();

  if (env.GLM_MOCK_MODE) {
    return createMockGlmClient();
  }

  return {
    async generateScript(input) {
      const response = await postJson<{
        choices?: Array<{ message?: { content?: string } }>;
      }>("/chat/completions", {
        model: env.GLM_CHAT_MODEL,
        temperature: 0.7,
        stream: false,
        messages: [
          {
            role: "system",
            content:
              "你是中文助眠冥想生成器。只输出 JSON，字段必须包含 scriptText, scriptSummary, openingExcerpt, scenePrompts, dominantMood, coverStyle。",
          },
          {
            role: "user",
            content: buildScriptPrompt(input),
          },
        ],
      });

      const content = response.choices?.[0]?.message?.content;

      if (!content) {
        throw new Error("GLM 未返回脚本内容。");
      }

      const payload = extractJsonBlock(content);

      return {
        ...payload,
        scenePrompts: payload.scenePrompts.slice(0, 3),
      };
    },

    async generateImages(session) {
      const response = await postJson<{
        data?: Array<{ url?: string }>;
      }>("/images/generations", {
        model: env.GLM_IMAGE_MODEL,
        prompt: buildImagePrompt(session),
        size: "1024x1024",
      });

      const urls = response.data
        ?.map((item) => item.url)
        .filter((item): item is string => Boolean(item));

      if (!urls?.length) {
        throw new Error("GLM 未返回图片地址。");
      }

      return urls;
    },

    async generateVoice(session) {
      const audio = await postAudio("/audio/speech", {
        model: env.GLM_VOICE_MODEL,
        input: trimForSpeech(session.scriptText),
        voice: voiceMap[session.voiceStyle],
        response_format: "wav",
      });

      const base64 = Buffer.from(audio).toString("base64");

      return {
        audioUrl: `data:audio/wav;base64,${base64}`,
      };
    },
  };
}
