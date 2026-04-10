import { z } from "zod";

const booleanFromEnv = z
  .union([z.literal("0"), z.literal("1"), z.literal("true"), z.literal("false")])
  .optional()
  .transform((value) => value === "1" || value === "true");

const envSchema = z.object({
  GLM_API_KEY: z.string().optional(),
  GLM_BASE_URL: z.string().url().default("https://open.bigmodel.cn/api/paas/v4"),
  GLM_CHAT_MODEL: z.string().default("glm-4-air"),
  GLM_IMAGE_MODEL: z.string().default("glm-image"),
  GLM_VOICE_MODEL: z.string().default("glm-tts"),
  GLM_MOCK_MODE: booleanFromEnv.default(false),
  GLM_MOCK_SCENARIO: z
    .enum(["success", "image_failure", "voice_failure"])
    .default("success"),
  SERENITY_DATA_DIR: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

export function getEnv(): AppEnv {
  return envSchema.parse({
    GLM_API_KEY: process.env.GLM_API_KEY,
    GLM_BASE_URL: process.env.GLM_BASE_URL,
    GLM_CHAT_MODEL: process.env.GLM_CHAT_MODEL,
    GLM_IMAGE_MODEL: process.env.GLM_IMAGE_MODEL,
    GLM_VOICE_MODEL: process.env.GLM_VOICE_MODEL,
    GLM_MOCK_MODE: process.env.GLM_MOCK_MODE,
    GLM_MOCK_SCENARIO: process.env.GLM_MOCK_SCENARIO,
    SERENITY_DATA_DIR: process.env.SERENITY_DATA_DIR,
  });
}
