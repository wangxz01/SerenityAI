# Guided Meditation App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the SerenityAI MVP Web app that generates Chinese sleep meditation scripts, visuals, and voiceovers with a GLM-first pipeline, explicit media fallbacks, and browser-local session history.

**Architecture:** Use a single `Next.js` App Router codebase. Keep domain rules and client utilities in `src/features/meditation`, server orchestration and GLM adapters in `src/server`, and route surfaces in `src/app`. Persist recent sessions in `IndexedDB`, keep active generation tasks in a Node-only file-backed store under `.data/`, and expose a small polling API for wizard, preview, and playback state.

**Tech Stack:** Next.js, React, TypeScript, Zod, IndexedDB (`idb`), Vitest + Testing Library, Playwright, GLM API adapters

---

## Proposed File Structure

### Root and tooling

- Modify: `.gitignore`
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `eslint.config.mjs`
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`
- Create: `playwright.config.ts`
- Create: `.env.example`
- Create: `README.md`

### App routes

- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `src/app/page.tsx`
- Create: `src/app/sessions/new/page.tsx`
- Create: `src/app/sessions/[id]/preview/page.tsx`
- Create: `src/app/sessions/[id]/page.tsx`
- Create: `src/app/api/sessions/route.ts`
- Create: `src/app/api/sessions/[id]/route.ts`
- Create: `src/app/api/sessions/[id]/confirm/route.ts`
- Create: `src/app/api/sessions/[id]/retry/route.ts`

### Meditation feature

- Create: `src/features/meditation/model.ts`
- Create: `src/features/meditation/state-machine.ts`
- Create: `src/features/meditation/prompts.ts`
- Create: `src/features/meditation/captions.ts`
- Create: `src/features/meditation/api-client.ts`
- Create: `src/features/meditation/history-db.ts`
- Create: `src/features/meditation/use-session-history.ts`
- Create: `src/features/meditation/use-session-status.ts`
- Create: `src/features/meditation/components/home-hero.tsx`
- Create: `src/features/meditation/components/recent-session-list.tsx`
- Create: `src/features/meditation/components/session-wizard.tsx`
- Create: `src/features/meditation/components/script-preview-card.tsx`
- Create: `src/features/meditation/components/generation-progress.tsx`
- Create: `src/features/meditation/components/player-shell.tsx`
- Create: `src/features/meditation/components/ambient-background.tsx`
- Create: `src/features/meditation/components/incomplete-session-panel.tsx`

### Server-only orchestration

- Create: `src/server/env.ts`
- Create: `src/server/glm/client.ts`
- Create: `src/server/glm/mock-client.ts`
- Create: `src/server/meditation/file-session-store.ts`
- Create: `src/server/meditation/fallback-media.ts`
- Create: `src/server/meditation/session-orchestrator.ts`

### Tests and fixtures

- Create: `tests/unit/app/home-page.test.tsx`
- Create: `tests/unit/app/preview-page.test.tsx`
- Create: `tests/unit/app/session-page.test.tsx`
- Create: `tests/unit/meditation/model.test.ts`
- Create: `tests/unit/meditation/state-machine.test.ts`
- Create: `tests/unit/meditation/prompts.test.ts`
- Create: `tests/unit/meditation/captions.test.ts`
- Create: `tests/unit/meditation/history-db.test.ts`
- Create: `tests/integration/server/session-orchestrator.test.ts`
- Create: `tests/integration/api/create-session.route.test.ts`
- Create: `tests/integration/api/confirm-session.route.test.ts`
- Create: `tests/integration/api/retry-session.route.test.ts`
- Create: `tests/e2e/session-success.spec.ts`
- Create: `tests/e2e/session-visual-fallback.spec.ts`
- Create: `tests/e2e/session-voice-retry.spec.ts`
- Create: `tests/fixtures/glm/script-response.json`
- Create: `tests/fixtures/glm/image-response.json`
- Create: `tests/fixtures/glm/voice-response.json`

## Implementation Notes Before Starting

- Treat `voice` failure as a recoverable non-playable state on the session detail page, not as a normal playable result.
- Treat `image` failure as a playable `partial_ready` state by switching to the local fallback mist animation.
- Keep route handlers thin. Business rules belong in `src/server/meditation/session-orchestrator.ts`.
- Use `export const runtime = 'nodejs'` on mutable API routes because the file-backed task store uses Node APIs.
- Keep GLM model names configurable through environment variables; do not hardcode speculative model IDs.

### Task 1: Bootstrap the App Shell and Tooling

**Files:**
- Modify: `.gitignore`
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `eslint.config.mjs`
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`
- Create: `playwright.config.ts`
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `src/app/page.tsx`
- Test: `tests/unit/app/home-page.test.tsx`

- [ ] **Step 1: Extend repo ignores for app artifacts**

Add runtime and tooling ignores to `.gitignore`:

```gitignore
.superpowers/
.next/
node_modules/
playwright-report/
test-results/
.data/
```

- [ ] **Step 2: Create the package and toolchain config**

Create `package.json` with scripts and dependencies:

```json
{
  "name": "serenity-ai",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "e2e": "playwright test"
  }
}
```

Runtime dependencies: `next`, `react`, `react-dom`, `zod`, `idb`, `clsx`.
Dev dependencies: `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `eslint`, `eslint-config-next`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `playwright`.

- [ ] **Step 3: Install dependencies**

Run: `pnpm install`
Expected: lockfile created and install exits `0`

- [ ] **Step 4: Write the failing home smoke test**

Create `tests/unit/app/home-page.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import HomePage from "@/app/page";

describe("HomePage", () => {
  it("renders the primary sleep CTA", () => {
    render(<HomePage />);
    expect(
      screen.getByRole("heading", { name: "为今晚生成一段只属于你的助眠冥想" }),
    ).toBeInTheDocument();
  });
});
```

- [ ] **Step 5: Run the smoke test to verify it fails**

Run: `pnpm vitest run tests/unit/app/home-page.test.tsx`
Expected: FAIL because `src/app/page.tsx` and the hero content do not exist yet

- [ ] **Step 6: Implement the base Next.js shell**

Create the minimum app shell:

```tsx
// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SerenityAI",
  description: "定制你的助眠冥想",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
```

```tsx
// src/app/page.tsx
export default function HomePage() {
  return (
    <main>
      <h1>为今晚生成一段只属于你的助眠冥想</h1>
      <p>晨雾微光风格的个性化冥想生成与播放。</p>
    </main>
  );
}
```

Add `src/app/globals.css` with the warm gray mist palette, typography, spacing tokens, and a basic centered layout.

- [ ] **Step 7: Run the smoke test to verify it passes**

Run: `pnpm vitest run tests/unit/app/home-page.test.tsx`
Expected: PASS with `1 passed`

- [ ] **Step 8: Commit the bootstrap**

Run:

```bash
git add .gitignore package.json tsconfig.json next.config.ts eslint.config.mjs vitest.config.ts vitest.setup.ts playwright.config.ts src/app/layout.tsx src/app/globals.css src/app/page.tsx tests/unit/app/home-page.test.tsx
git commit -m "chore: bootstrap serenity web app"
```

### Task 2: Define the Meditation Domain Model and State Rules

**Files:**
- Create: `src/features/meditation/model.ts`
- Create: `src/features/meditation/state-machine.ts`
- Create: `src/features/meditation/prompts.ts`
- Create: `src/features/meditation/captions.ts`
- Test: `tests/unit/meditation/model.test.ts`
- Test: `tests/unit/meditation/state-machine.test.ts`
- Test: `tests/unit/meditation/prompts.test.ts`
- Test: `tests/unit/meditation/captions.test.ts`

- [ ] **Step 1: Write failing tests for schema, prompts, and status rules**

Cover these cases:

- valid wizard input parses successfully
- invalid duration is rejected
- `script_ready` can transition to `generating_media`
- `failed` voice sessions remain retryable
- caption timing sums to the requested duration
- prompts include sleep goal, tone, and freeform direction

- [ ] **Step 2: Run the domain tests to verify failure**

Run:

```bash
pnpm vitest run tests/unit/meditation/model.test.ts tests/unit/meditation/state-machine.test.ts tests/unit/meditation/prompts.test.ts tests/unit/meditation/captions.test.ts
```

Expected: FAIL because the meditation domain files do not exist

- [ ] **Step 3: Implement the typed domain model**

Create `src/features/meditation/model.ts` with Zod schemas and exported TS types:

```ts
export const createSessionInputSchema = z.object({
  durationMinutes: z.number().int().min(5).max(30),
  goal: z.enum(["fall_asleep", "ease_tension", "body_relaxation"]),
  tone: z.enum(["soft", "grounding", "airy"]),
  voiceStyle: z.enum(["warm", "deep", "neutral"]),
  speakingPace: z.enum(["slow", "very_slow"]),
  visualMood: z.array(z.string()).min(1).max(3),
  freePrompt: z.string().trim().max(300).optional(),
});
```

Include `MeditationSession`, `CaptionCue`, `RetryableStep`, and `SessionStatus` exports.

- [ ] **Step 4: Implement state helpers and playback guards**

Create `src/features/meditation/state-machine.ts`:

```ts
export function canEnterPlayer(session: MeditationSession) {
  return Boolean(session.audioUrl) &&
    (session.status === "ready" || session.status === "partial_ready");
}

export function markVoiceFailure(session: MeditationSession): MeditationSession {
  return {
    ...session,
    status: "failed",
    errorStage: "voice",
    retryableSteps: ["voice"],
  };
}
```

Ensure image fallback lands in `partial_ready`, while voice failure lands in `failed`.

- [ ] **Step 5: Implement prompt and caption helpers**

Create `src/features/meditation/prompts.ts` and `src/features/meditation/captions.ts` with:

```ts
export function buildScriptPrompt(input: CreateSessionInput): string
export function buildImagePrompt(session: MeditationSession): string
export function estimateCaptions(scriptText: string, durationSeconds: number): CaptionCue[]
```

`estimateCaptions` should split by paragraph or sentence and assign time proportionally by character count so subtitles always exist even if the TTS provider has no timestamps.

- [ ] **Step 6: Run the domain tests to verify they pass**

Run:

```bash
pnpm vitest run tests/unit/meditation/model.test.ts tests/unit/meditation/state-machine.test.ts tests/unit/meditation/prompts.test.ts tests/unit/meditation/captions.test.ts
```

Expected: PASS with all domain tests green

- [ ] **Step 7: Commit the domain layer**

Run:

```bash
git add src/features/meditation/model.ts src/features/meditation/state-machine.ts src/features/meditation/prompts.ts src/features/meditation/captions.ts tests/unit/meditation/model.test.ts tests/unit/meditation/state-machine.test.ts tests/unit/meditation/prompts.test.ts tests/unit/meditation/captions.test.ts
git commit -m "feat: add meditation session domain"
```

### Task 3: Build the GLM Adapter and File-Backed Session Orchestrator

**Files:**
- Create: `src/server/env.ts`
- Create: `src/server/glm/client.ts`
- Create: `src/server/glm/mock-client.ts`
- Create: `src/server/meditation/file-session-store.ts`
- Create: `src/server/meditation/fallback-media.ts`
- Create: `src/server/meditation/session-orchestrator.ts`
- Create: `tests/fixtures/glm/script-response.json`
- Create: `tests/fixtures/glm/image-response.json`
- Create: `tests/fixtures/glm/voice-response.json`
- Test: `tests/integration/server/session-orchestrator.test.ts`

- [ ] **Step 1: Write the failing orchestrator integration test**

Create tests for:

- script generation moves a new session to `script_ready`
- image failure plus audio success yields `partial_ready` with fallback media
- voice failure preserves script content and yields `failed` with retryable voice
- `GLM_MOCK_MODE=1` swaps in fixture-backed responses

- [ ] **Step 2: Run the orchestrator test to verify it fails**

Run: `pnpm vitest run tests/integration/server/session-orchestrator.test.ts`
Expected: FAIL because the server adapters and orchestrator do not exist

- [ ] **Step 3: Implement environment parsing and the GLM client boundary**

Create `src/server/env.ts`:

```ts
export const env = envSchema.parse({
  GLM_API_KEY: process.env.GLM_API_KEY,
  GLM_BASE_URL: process.env.GLM_BASE_URL,
  GLM_CHAT_MODEL: process.env.GLM_CHAT_MODEL,
  GLM_IMAGE_MODEL: process.env.GLM_IMAGE_MODEL,
  GLM_VOICE_MODEL: process.env.GLM_VOICE_MODEL,
  GLM_MOCK_MODE: process.env.GLM_MOCK_MODE,
});
```

Create `src/server/glm/client.ts` with a small interface:

```ts
export interface GlmClient {
  generateScript(input: CreateSessionInput): Promise<GeneratedScript>;
  generateImages(session: MeditationSession): Promise<string[]>;
  generateVoice(session: MeditationSession): Promise<{ audioUrl: string }>;
}
```

- [ ] **Step 4: Implement the file-backed task store**

Create `src/server/meditation/file-session-store.ts` using `node:fs/promises` and `.data/sessions/<id>.json`:

```ts
export async function saveSession(session: MeditationSession) { /* write JSON */ }
export async function getSession(id: string) { /* read JSON */ }
export async function patchSession(id: string, patch: Partial<MeditationSession>) { /* merge and save */ }
```

Create `.data/sessions` lazily on first write.

- [ ] **Step 5: Implement fallback media and orchestration**

Create `src/server/meditation/fallback-media.ts` and `src/server/meditation/session-orchestrator.ts`.

Core orchestration rule:

```ts
const [imagesResult, voiceResult] = await Promise.allSettled([
  glm.generateImages(scriptReadySession),
  glm.generateVoice(scriptReadySession),
]);

if (voiceResult.status === "rejected") {
  return store.patchSession(id, markVoiceFailure(scriptReadySession));
}

if (imagesResult.status === "rejected") {
  return store.patchSession(id, {
    status: "partial_ready",
    imageUrls: [],
    errorStage: "image",
    audioUrl: voiceResult.value.audioUrl,
  });
}
```

`fallback-media.ts` should describe the local mist fallback behavior used by the player when `imageUrls` is empty. Persist every transition so refresh and polling can recover progress.

- [ ] **Step 6: Run the orchestrator test to verify it passes**

Run: `pnpm vitest run tests/integration/server/session-orchestrator.test.ts`
Expected: PASS with fallback and retry logic verified

- [ ] **Step 7: Commit the server orchestration layer**

Run:

```bash
git add src/server/env.ts src/server/glm/client.ts src/server/glm/mock-client.ts src/server/meditation/file-session-store.ts src/server/meditation/fallback-media.ts src/server/meditation/session-orchestrator.ts tests/fixtures/glm/script-response.json tests/fixtures/glm/image-response.json tests/fixtures/glm/voice-response.json tests/integration/server/session-orchestrator.test.ts
git commit -m "feat: add glm orchestration pipeline"
```

### Task 4: Expose the Session API Surface

**Files:**
- Create: `src/app/api/sessions/route.ts`
- Create: `src/app/api/sessions/[id]/route.ts`
- Create: `src/app/api/sessions/[id]/confirm/route.ts`
- Create: `src/app/api/sessions/[id]/retry/route.ts`
- Test: `tests/integration/api/create-session.route.test.ts`
- Test: `tests/integration/api/confirm-session.route.test.ts`
- Test: `tests/integration/api/retry-session.route.test.ts`

- [ ] **Step 1: Write failing API route tests**

Cover:

- `POST /api/sessions` returns `202` with `{ id, status }`
- `GET /api/sessions/[id]` returns the latest persisted session snapshot
- `POST /api/sessions/[id]/confirm` starts media generation only from `script_ready`
- `POST /api/sessions/[id]/retry` supports `voice` retry and rejects unknown steps

- [ ] **Step 2: Run the API tests to verify they fail**

Run:

```bash
pnpm vitest run tests/integration/api/create-session.route.test.ts tests/integration/api/confirm-session.route.test.ts tests/integration/api/retry-session.route.test.ts
```

Expected: FAIL because the route handlers do not exist

- [ ] **Step 3: Implement `POST /api/sessions` and `GET /api/sessions/[id]`**

Create thin handlers with `runtime = "nodejs"` and `dynamic = "force-dynamic"`:

```ts
export async function POST(request: Request) {
  const input = createSessionInputSchema.parse(await request.json());
  const session = await sessionOrchestrator.startScriptGeneration(input);
  return Response.json({ id: session.id, status: session.status }, { status: 202 });
}
```

- [ ] **Step 4: Implement confirm and retry actions**

`confirm` should only accept `script_ready`.
`retry` should accept a JSON body such as:

```json
{ "step": "voice" }
```

Reject invalid transitions with `409` instead of silently mutating state.

- [ ] **Step 5: Run the API tests to verify they pass**

Run:

```bash
pnpm vitest run tests/integration/api/create-session.route.test.ts tests/integration/api/confirm-session.route.test.ts tests/integration/api/retry-session.route.test.ts
```

Expected: PASS with route contract verified

- [ ] **Step 6: Commit the API surface**

Run:

```bash
git add src/app/api/sessions/route.ts src/app/api/sessions/[id]/route.ts src/app/api/sessions/[id]/confirm/route.ts src/app/api/sessions/[id]/retry/route.ts tests/integration/api/create-session.route.test.ts tests/integration/api/confirm-session.route.test.ts tests/integration/api/retry-session.route.test.ts
git commit -m "feat: add session api routes"
```

### Task 5: Add Browser History Persistence and Client API Helpers

**Files:**
- Create: `src/features/meditation/api-client.ts`
- Create: `src/features/meditation/history-db.ts`
- Create: `src/features/meditation/use-session-history.ts`
- Test: `tests/unit/meditation/history-db.test.ts`

- [ ] **Step 1: Write the failing history persistence test**

Create tests for:

- saving a finished session summary
- returning the most recent sessions first
- updating an existing session instead of duplicating it
- capping history length to the latest 10 items

- [ ] **Step 2: Run the history test to verify it fails**

Run: `pnpm vitest run tests/unit/meditation/history-db.test.ts`
Expected: FAIL because the history store does not exist

- [ ] **Step 3: Implement IndexedDB persistence**

Create `src/features/meditation/history-db.ts` with `idb`:

```ts
export async function saveRecentSession(session: MeditationSessionSummary): Promise<void>
export async function listRecentSessions(): Promise<MeditationSessionSummary[]>
```

Use a single object store keyed by `id` and trim to the latest 10 entries after each save.

- [ ] **Step 4: Implement fetch wrappers and the history hook**

Create `src/features/meditation/api-client.ts` and `src/features/meditation/use-session-history.ts`:

```ts
export async function createSession(input: CreateSessionInput) { /* fetch POST /api/sessions */ }
export async function fetchSession(id: string) { /* fetch GET /api/sessions/[id] */ }
export async function confirmSession(id: string) { /* fetch POST /confirm */ }
export async function retrySession(id: string, step: RetryableStep) { /* fetch POST /retry */ }
```

The hook should load history on mount and expose `refreshHistory`.

- [ ] **Step 5: Run the history test to verify it passes**

Run: `pnpm vitest run tests/unit/meditation/history-db.test.ts`
Expected: PASS with `history-db.test.ts` green

- [ ] **Step 6: Commit browser persistence**

Run:

```bash
git add src/features/meditation/api-client.ts src/features/meditation/history-db.ts src/features/meditation/use-session-history.ts tests/unit/meditation/history-db.test.ts
git commit -m "feat: add local session history"
```

### Task 6: Build the Home Screen and Session Wizard

**Files:**
- Create: `src/features/meditation/components/home-hero.tsx`
- Create: `src/features/meditation/components/recent-session-list.tsx`
- Create: `src/features/meditation/components/session-wizard.tsx`
- Modify: `src/app/page.tsx`
- Create: `src/app/sessions/new/page.tsx`
- Test: `tests/unit/app/home-page.test.tsx`

- [ ] **Step 1: Expand the home-page test to cover real content**

Add assertions for:

- primary CTA to start a new session
- recent sessions section
- at least one sleep preset card

- [ ] **Step 2: Run the updated home-page test to verify it fails**

Run: `pnpm vitest run tests/unit/app/home-page.test.tsx`
Expected: FAIL because the current home page is only the bootstrap placeholder

- [ ] **Step 3: Implement the hero and recent session list**

Create focused components:

```tsx
// src/features/meditation/components/home-hero.tsx
export function HomeHero() {
  return (
    <section>
      <p>晨雾微光</p>
      <h1>为今晚生成一段只属于你的助眠冥想</h1>
      <a href="/sessions/new">开始定制</a>
    </section>
  );
}
```

`RecentSessionList` should accept an array of locally persisted session summaries and render resumable cards.

- [ ] **Step 4: Implement the three-step wizard**

Create `src/features/meditation/components/session-wizard.tsx` and `src/app/sessions/new/page.tsx`.

Wizard sections:

- `基础参数`: 时长、目标、语气
- `声音与氛围`: 音色、语速、视觉关键词
- `补充描述`: 自由描述

Submit should call `createSession`, then route to `/sessions/[id]/preview`.

- [ ] **Step 5: Run the home-page test again**

Run: `pnpm vitest run tests/unit/app/home-page.test.tsx`
Expected: PASS with the richer home experience rendered

- [ ] **Step 6: Commit the landing and wizard UI**

Run:

```bash
git add src/app/page.tsx src/app/sessions/new/page.tsx src/features/meditation/components/home-hero.tsx src/features/meditation/components/recent-session-list.tsx src/features/meditation/components/session-wizard.tsx tests/unit/app/home-page.test.tsx
git commit -m "feat: add home screen and session wizard"
```

### Task 7: Build Script Preview, Polling, and Confirmation Flow

**Files:**
- Create: `src/features/meditation/use-session-status.ts`
- Create: `src/features/meditation/components/script-preview-card.tsx`
- Create: `src/features/meditation/components/generation-progress.tsx`
- Create: `src/app/sessions/[id]/preview/page.tsx`
- Test: `tests/unit/app/preview-page.test.tsx`

- [ ] **Step 1: Write a failing preview flow test**

Create a page-level test or component test covering:

- generating state renders progress text
- `script_ready` renders summary plus confirm button
- confirm starts media generation and swaps back to progress

- [ ] **Step 2: Run the preview test to verify it fails**

Run: `pnpm vitest run tests/unit/app/preview-page.test.tsx`
Expected: FAIL because the preview page and polling hook do not exist yet

- [ ] **Step 3: Implement the polling hook**

Create `src/features/meditation/use-session-status.ts`:

```ts
export function useSessionStatus(id: string) {
  // fetch /api/sessions/[id] on an interval until script_ready, ready, partial_ready, or failed
}
```

Stop polling on terminal states and expose `refreshNow`.

- [ ] **Step 4: Implement the preview UI**

`script-preview-card.tsx` should render:

- summary
- selected duration
- tone + voice recap
- opening excerpt
- visual keywords
- actions: confirm, regenerate script, return to edit

`generation-progress.tsx` should render stage-specific copy such as `正在生成冥想脚本...` and `正在合成旁白与画面...`.

- [ ] **Step 5: Implement the preview route**

On `/sessions/[id]/preview`:

- show script generation progress until `script_ready`
- on confirm, call `confirmSession(id)`
- when status becomes playable, redirect to `/sessions/[id]`
- when voice generation fails, redirect to `/sessions/[id]` so the user sees the recoverable incomplete state

- [ ] **Step 6: Run the preview test to verify it passes**

Run: `pnpm vitest run tests/unit/app/preview-page.test.tsx`
Expected: PASS with preview and polling behavior covered

- [ ] **Step 7: Commit the preview flow**

Run:

```bash
git add src/features/meditation/use-session-status.ts src/features/meditation/components/script-preview-card.tsx src/features/meditation/components/generation-progress.tsx src/app/sessions/[id]/preview/page.tsx tests/unit/app/preview-page.test.tsx
git commit -m "feat: add script preview workflow"
```

### Task 8: Build the Player and Recoverable Incomplete State

**Files:**
- Create: `src/features/meditation/components/player-shell.tsx`
- Create: `src/features/meditation/components/ambient-background.tsx`
- Create: `src/features/meditation/components/incomplete-session-panel.tsx`
- Create: `src/app/sessions/[id]/page.tsx`
- Test: `tests/unit/app/session-page.test.tsx`

- [ ] **Step 1: Write a failing player state test**

Cover:

- playable session shows audio controls and subtitles
- image fallback session still renders the ambient background
- voice-failed session shows retry UI instead of normal player controls

- [ ] **Step 2: Run the player test to verify it fails**

Run: `pnpm vitest run tests/unit/app/session-page.test.tsx`
Expected: FAIL because the session page and player components do not exist

- [ ] **Step 3: Implement the ambient background and subtitle player**

Create `ambient-background.tsx` and `player-shell.tsx`.

`ambient-background.tsx` should:

- prefer `imageUrls[0]` as the scene layer
- add soft mist/opacity animation
- fall back to a pure CSS mist scene when `imageUrls` is empty

`player-shell.tsx` should:

- render an `<audio>` element
- show current progress
- highlight current caption cue
- expose replay action

- [ ] **Step 4: Implement the incomplete session panel**

Create `incomplete-session-panel.tsx`:

```tsx
export function IncompleteSessionPanel({ session }: Props) {
  return (
    <section>
      <h1>旁白暂时还没有生成完成</h1>
      <p>{session.scriptSummary}</p>
      <button>重试旁白生成</button>
    </section>
  );
}
```

This page must still show the generated summary and visual intent so the session feels recoverable, not lost.

- [ ] **Step 5: Implement the session detail route**

On `/sessions/[id]`:

- if `canEnterPlayer(session)` is true, render `PlayerShell`
- if status is `failed` with `errorStage === "voice"`, render `IncompleteSessionPanel`
- if status is still generating, render `GenerationProgress`

Save playable sessions into IndexedDB after a successful fetch so the home page can show them later.

- [ ] **Step 6: Run the player test to verify it passes**

Run: `pnpm vitest run tests/unit/app/session-page.test.tsx`
Expected: PASS with ready, partial, and failed voice states covered

- [ ] **Step 7: Commit the playback experience**

Run:

```bash
git add src/features/meditation/components/player-shell.tsx src/features/meditation/components/ambient-background.tsx src/features/meditation/components/incomplete-session-panel.tsx src/app/sessions/[id]/page.tsx tests/unit/app/session-page.test.tsx
git commit -m "feat: add meditation player and retry state"
```

### Task 9: Add End-to-End Coverage and Delivery Docs

**Files:**
- Create: `.env.example`
- Create: `README.md`
- Create: `tests/e2e/session-success.spec.ts`
- Create: `tests/e2e/session-visual-fallback.spec.ts`
- Create: `tests/e2e/session-voice-retry.spec.ts`

- [ ] **Step 1: Write the failing end-to-end specs**

Create Playwright scenarios for:

- full success path from home to playable session
- image failure path with fallback mist background
- voice failure path with retry CTA

Use `GLM_MOCK_MODE=1` so tests stay deterministic.

- [ ] **Step 2: Run the end-to-end specs to observe current failures**

Run: `pnpm exec playwright test`
Expected: at least one FAIL exposing missing selectors, redirects, or async timing gaps

- [ ] **Step 3: Fix test-discovered gaps and add delivery docs**

Create `.env.example`:

```dotenv
GLM_API_KEY=
GLM_BASE_URL=
GLM_CHAT_MODEL=
GLM_IMAGE_MODEL=
GLM_VOICE_MODEL=
GLM_MOCK_MODE=0
```

Create `README.md` with:

- local setup
- required env vars
- mock mode usage
- test commands
- note that `.data/` is local task storage for the MVP

- [ ] **Step 4: Run the full verification suite**

Run:

```bash
pnpm lint
pnpm test
pnpm exec playwright test
pnpm build
```

Expected:

- ESLint exits `0`
- Vitest exits `0`
- Playwright exits `0`
- Next build exits `0`

- [ ] **Step 5: Commit the final verified MVP**

Run:

```bash
git add .env.example README.md src/app src/features src/server tests/e2e
git commit -m "feat: ship serenity meditation mvp"
```

## Manual Plan Review Checklist

Use this checklist locally because this session is not authorized to spawn reviewer subagents automatically:

- [ ] Every spec requirement maps to at least one task
- [ ] No task depends on an undefined file or missing API
- [ ] Voice failure never routes to a normal playable state
- [ ] Image failure still ends in a playable state
- [ ] Browser-local history remains independent from server task persistence
- [ ] All automated tests use mocks instead of live GLM responses
- [ ] Final verification commands cover lint, unit/integration tests, end-to-end tests, and production build

## Execution Handoff

Plan execution should proceed in order. Do not skip the red/green steps. If implementation starts in this session, use one task at a time and re-verify after each commit-sized change.
