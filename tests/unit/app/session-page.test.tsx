import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SessionScreen } from "@/app/sessions/[id]/page";
import type { MeditationSession } from "@/features/meditation/model";

const baseSession: MeditationSession = {
  id: "session-1",
  createdAt: "2026-04-10T20:00:00.000Z",
  updatedAt: "2026-04-10T20:00:00.000Z",
  status: "ready",
  durationMinutes: 10,
  goal: "fall_asleep",
  tone: "soft",
  voiceStyle: "warm",
  speakingPace: "slow",
  visualMood: ["晨雾", "微光"],
  freePrompt: "像快天亮一样安静。",
  scriptText: "闭上眼睛，慢慢呼吸。",
  scriptSummary: "一段柔和的睡前冥想。",
  openingExcerpt: "闭上眼睛，慢慢呼吸。",
  scenePrompts: ["晨雾湖面", "暖灰微光"],
  imageUrls: ["https://example.com/image.jpg"],
  audioUrl: "data:audio/wav;base64,AAAA",
  captions: [
    {
      id: "cue-1",
      text: "闭上眼睛，慢慢呼吸。",
      startMs: 0,
      endMs: 4000,
    },
  ],
  coverStyle: "mist",
  dominantMood: "安静",
  errorStage: null,
  errorMessage: "",
  retryableSteps: [],
};

describe("SessionScreen", () => {
  it("shows audio controls and subtitles for playable sessions", () => {
    render(<SessionScreen onRetry={vi.fn()} session={baseSession} />);

    expect(screen.getByText("一段柔和的睡前冥想。")).toBeInTheDocument();
    expect(screen.getByText("闭上眼睛，慢慢呼吸。")).toBeInTheDocument();
    expect(screen.getByTestId("ambient-background")).toBeInTheDocument();
  });

  it("still renders the ambient background when image generation fell back", () => {
    render(
      <SessionScreen
        onRetry={vi.fn()}
        session={{ ...baseSession, status: "partial_ready", imageUrls: [] }}
      />,
    );

    expect(screen.getByTestId("ambient-background")).toBeInTheDocument();
  });

  it("shows retry UI instead of normal player controls when voice generation failed", () => {
    render(
      <SessionScreen
        onRetry={vi.fn()}
        session={{
          ...baseSession,
          status: "failed",
          audioUrl: "",
          imageUrls: [],
          errorStage: "voice",
          retryableSteps: ["voice"],
        }}
      />,
    );

    expect(screen.getByRole("button", { name: "重试旁白生成" })).toBeInTheDocument();
    expect(screen.queryByText("正在播放")).not.toBeInTheDocument();
  });

  it("shows the backend error message when script generation fails", () => {
    render(
      <SessionScreen
        onRetry={vi.fn()}
        session={{
          ...baseSession,
          status: "failed",
          audioUrl: "",
          imageUrls: [],
          errorStage: "script",
          errorMessage: "GLM 请求失败 429 请求过于频繁或额度受限，quota exceeded",
          retryableSteps: ["script"],
        }}
      />,
    );

    expect(screen.getByText("生成过程中出现问题。")).toBeInTheDocument();
    expect(
      screen.getByText("GLM 请求失败 429 请求过于频繁或额度受限，quota exceeded"),
    ).toBeInTheDocument();
  });
});
