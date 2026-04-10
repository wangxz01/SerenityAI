import type { CaptionCue } from "@/features/meditation/model";

function splitScript(scriptText: string) {
  return scriptText
    .split(/\n+/)
    .flatMap((block) => block.split(/(?<=[。！？!?])/u))
    .map((part) => part.trim())
    .filter(Boolean);
}

export function estimateCaptions(scriptText: string, durationSeconds: number): CaptionCue[] {
  const segments = splitScript(scriptText);

  if (!segments.length || durationSeconds <= 0) {
    return [];
  }

  const totalCharacters = segments.reduce((sum, segment) => sum + segment.length, 0);
  const totalMs = durationSeconds * 1000;
  let cursor = 0;

  return segments.map((segment, index) => {
    const remainingSegments = segments.length - index;
    const remainingMs = totalMs - cursor;
    const share =
      index === segments.length - 1
        ? remainingMs
        : Math.max(
            1200,
            Math.round((segment.length / totalCharacters) * totalMs),
          );
    const maxAllowed = remainingMs - (remainingSegments - 1) * 1200;
    const safeDuration = index === segments.length - 1 ? remainingMs : Math.min(share, maxAllowed);
    const cue: CaptionCue = {
      id: `cue-${index + 1}`,
      text: segment,
      startMs: cursor,
      endMs: cursor + safeDuration,
    };

    cursor = cue.endMs;
    return cue;
  });
}

