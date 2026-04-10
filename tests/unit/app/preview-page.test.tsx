import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { MeditationSession } from "@/features/meditation/model";

const pushMock = vi.fn();
const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
}));

vi.mock("@/features/meditation/use-session-status", () => ({
  useSessionStatus: vi.fn(),
}));

vi.mock("@/features/meditation/api-client", () => ({
  confirmSession: vi.fn(async () => ({
    id: "session-1",
    status: "generating_media",
  })),
  retrySession: vi.fn(async () => ({
    id: "session-1",
    status: "generating_script",
  })),
}));

import { PreviewScreen } from "@/app/sessions/[id]/preview/page";
import { useSessionStatus } from "@/features/meditation/use-session-status";

const baseSession: MeditationSession = {
  id: "session-1",
  createdAt: "2026-04-10T20:00:00.000Z",
  updatedAt: "2026-04-10T20:00:00.000Z",
  status: "script_ready",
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
  imageUrls: [],
  audioUrl: "",
  captions: [],
  coverStyle: "mist",
  dominantMood: "安静",
  errorStage: null,
  errorMessage: "",
  retryableSteps: [],
};

describe("PreviewScreen", () => {
  it("renders progress text while generating", () => {
    vi.mocked(useSessionStatus).mockReturnValue({
      session: { ...baseSession, status: "generating_script" },
      isLoading: false,
      error: "",
      refreshNow: vi.fn(),
    });

    render(<PreviewScreen id="session-1" />);

    expect(screen.getByRole("heading", { name: "正在生成冥想脚本..." })).toBeInTheDocument();
  });

  it("renders summary and confirm button when script is ready", () => {
    vi.mocked(useSessionStatus).mockReturnValue({
      session: baseSession,
      isLoading: false,
      error: "",
      refreshNow: vi.fn(),
    });

    render(<PreviewScreen id="session-1" />);

    expect(screen.getByText("一段柔和的睡前冥想。")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "确认并生成成品" })).toBeInTheDocument();
  });

  it("navigates to the session page after confirm starts media generation", async () => {
    const user = userEvent.setup();
    vi.mocked(useSessionStatus).mockReturnValue({
      session: baseSession,
      isLoading: false,
      error: "",
      refreshNow: vi.fn(),
    });

    render(<PreviewScreen id="session-1" />);
    await user.click(screen.getByRole("button", { name: "确认并生成成品" }));

    expect(replaceMock).toHaveBeenCalledWith("/sessions/session-1");
  });
});
