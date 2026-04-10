import { describe, expect, it } from "vitest";

import { estimateCaptions } from "@/features/meditation/captions";

describe("estimateCaptions", () => {
  it("splits the script into caption cues", () => {
    const cues = estimateCaptions("闭上眼睛。慢慢呼吸。让肩膀放松。", 12);

    expect(cues).toHaveLength(3);
    expect(cues[0]?.text).toContain("闭上眼睛");
  });

  it("makes the final cue end exactly at the requested duration", () => {
    const cues = estimateCaptions("第一句。第二句更长一些。第三句。", 18);

    expect(cues.at(-1)?.endMs).toBe(18_000);
    expect(cues[0]?.startMs).toBe(0);
  });

  it("returns an empty array when duration is invalid", () => {
    expect(estimateCaptions("只是一句。", 0)).toEqual([]);
  });
});
