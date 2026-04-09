# Guided Meditation App Design

**Date:** 2026-04-10
**Status:** Approved for planning
**Product:** SerenityAI
**Platform:** Web application
**Primary language:** Simplified Chinese
**Primary scenario:** Sleep-focused guided meditation

---

## 1. Goal

Build a Web app that lets users create custom guided meditation sessions with:

- structured session customization plus freeform input
- AI-generated Chinese meditation scripts
- AI-generated session visuals with a stable fallback path
- AI-generated Chinese voiceovers
- in-app playback with subtitles and session history saved locally in the browser

The first version is a real MVP, not a static prototype. It should produce usable sessions end to end and remain functional when part of the media pipeline fails.

## 2. Confirmed Scope

### In scope

- Web app only
- Chinese interface and Chinese generated content
- Sleep-oriented meditation experience
- hybrid creation flow: form wizard plus optional freeform prompt
- session script review before generating final media
- AI voice selection from built-in voices only
- local history without login
- in-app playback only, no export/download
- AI-generated scene images as the primary visual output
- GLM-first integration strategy
- fallback handling for failed media generation

### Out of scope

- native mobile app
- user accounts or cloud sync
- user-uploaded voice cloning
- bilingual UI/content
- audio download or packaged asset export
- fully editable script authoring
- complex social or sharing features
- subscription, billing, or onboarding funnels

## 3. Product Principles

- The experience must feel calm, warm, and low-pressure.
- The creation flow must stay short and understandable.
- The user should always know which generation stage is currently running.
- The product should avoid full dead ends; partial results are better than opaque failure.
- The visual language should follow the approved "晨雾微光" direction: warm gray, misty, soft-focus, subdued contrast.

## 4. User Experience Overview

The app consists of four primary surfaces:

1. **Home**
   Entry point for creating a session, resuming recent sessions, and browsing a few sleep-oriented presets.

2. **Creation Wizard**
   A compact guided flow where the user configures the session.

3. **Script Preview**
   A checkpoint screen that shows the generated script summary and key attributes before spending more time and cost on media generation.

4. **Player**
   The main playback experience with audio, subtitles, background visuals, and replay/regenerate actions.

## 5. Primary User Flow

1. User lands on Home.
2. User starts a new session.
3. User completes a 3-step wizard:
   - basic session settings
   - voice and visual preferences
   - optional freeform description
4. App sends a generation request for the meditation script.
5. Backend generates:
   - full Chinese meditation script
   - short summary for preview
   - supporting metadata such as tone, scene keywords, and pacing hints
6. User sees Script Preview and chooses:
   - confirm and continue
   - discard and start over
7. On confirm, app triggers media generation:
   - voiceover
   - scene imagery
   - subtitles/cue timing
8. App assembles playback resources and navigates to Player.
9. Session is saved to local browser storage for later replay.

## 6. Creation Wizard Design

The wizard should remain intentionally short. Proposed steps:

### Step 1: Session Basics

- duration
- goal/intensity
- tone

### Step 2: Voice and Atmosphere

- voice style
- speaking pace
- visual mood keywords

### Step 3: Freeform Direction

- optional freeform prompt
- examples such as "帮我做一段 10 分钟、像在柔雾清晨慢慢入睡的冥想"

The wizard should show progress clearly and avoid large forms on a single screen.

## 7. Home Screen Design

The Home screen should emphasize a single clear value proposition:

> 为今晚生成一段只属于你的助眠冥想

It should include:

- primary CTA to start a session
- recent sessions from browser history
- curated starter presets for common sleep needs
- visual treatment aligned with the "晨雾微光" direction

Recent sessions should be accessible without login because history is stored locally in the browser.

## 8. Script Preview Design

This screen is the most important confirmation checkpoint in the product.

It should display:

- short summary of the generated session
- selected duration
- tone/voice summary
- opening excerpt or representative lines
- visual keywords or expected scene description

Actions:

- `确认并生成成品`
- `重新生成脚本`
- `返回修改参数`

The full script may be available in an expandable area, but the page should remain summary-first so the decision is quick.

## 9. Player Design

The Player is the product core and should be visually focused, not dashboard-like.

It should include:

- audio playback controls
- current progress
- subtitle display
- background visual layer
- session title and summary
- replay and regenerate entry points

The player visual system should support:

- AI-generated scene images as the primary background
- soft motion overlays such as drifting mist, subtle parallax, or opacity breathing
- low-stimulation animation appropriate for sleep use

## 10. Visual Direction

Approved direction: **晨雾微光**

Key attributes:

- warm gray and muted beige-blue palette
- soft-focus gradients
- atmospheric mist and gentle glow
- low contrast
- quiet, restorative mood

This should not look like a flashy "AI generator" product. It should feel more like a soft sleep ritual.

## 11. Core Data Model

The product centers on a single main entity: `MeditationSession`.

Suggested fields:

- `id`
- `createdAt`
- `updatedAt`
- `status`
- `duration`
- `goal`
- `tone`
- `voiceStyle`
- `speakingPace`
- `visualMood`
- `freePrompt`
- `scriptText`
- `scriptSummary`
- `openingExcerpt`
- `scenePrompts`
- `imageUrls`
- `audioUrl`
- `captions`
- `coverStyle`
- `dominantMood`
- `errorStage`
- `errorMessage`
- `retryableSteps`

This model should support both complete and partial results.

## 12. Generation State Machine

The app should treat generation as a state machine rather than a single opaque async action.

Recommended states:

- `draft`
- `generating_script`
- `script_ready`
- `generating_media`
- `ready`
- `partial_ready`
- `failed`

### State meaning

- `draft`: local form state before submission
- `generating_script`: backend is producing script and summary
- `script_ready`: previewable script exists and awaits user confirmation
- `generating_media`: voice/images/captions are being generated
- `ready`: all required assets succeeded
- `partial_ready`: script is usable but one media component fell back or failed
- `failed`: session cannot currently be played and needs retry or restart

## 13. Error Handling and Fallback Strategy

The product should use a GLM-first primary path with internal fallbacks.

### Primary path

- generate script with GLM
- generate image prompts and images with GLM
- generate Chinese voiceover with GLM

### Fallback behavior

- If image generation fails:
  use a prebuilt "晨雾微光" animated background and continue to playback

- If voiceover fails:
  keep the generated script and summary, mark the session as incomplete, and allow retry
  from a non-playable session detail state; do not route into the normal player until
  a valid `audioUrl` exists

- If script generation fails:
  stop the flow, show a clear stage-specific error, and allow full retry

### Error UX requirements

- error messages must identify the failed stage
- retries should be step-specific where possible
- the app should preserve successful intermediate results
- refreshing the page should not erase server-side generation progress
- voice generation failure must keep the session recoverable without pretending playback is ready

## 14. Technical Architecture

Recommended stack:

- `Next.js`
- `TypeScript`
- App Router for app structure
- server routes/actions for AI orchestration
- browser storage for local history

### Responsibilities

**Frontend**

- Home, Wizard, Script Preview, Player
- local persistence of session history and preferences
- polling or resuming task progress
- playback UI and subtitle rendering

**Backend**

- prompt construction
- GLM API integration
- task orchestration
- generation status reporting
- media metadata assembly

### Storage

- browser-side local history: `IndexedDB`
- server-side temporary task state: implementation-defined, but must survive refresh during active generation
- media storage abstraction: should allow replacing temporary URLs with durable object storage later

## 15. Integration Strategy

The first version should be optimized for a small number of clear adapters, not a large plugin system.

Recommended service layers:

- `ScriptGenerationService`
- `ImageGenerationService`
- `VoiceGenerationService`
- `SessionAssemblyService`
- `SessionRepository` for browser/local persistence and task lookup

Even if GLM backs multiple capabilities, separate adapters are still useful for testing and future replacement.

## 16. History and Persistence

No account system is required in V1.

The app should store a local history of recently generated sessions in the current browser. Users should be able to:

- reopen a finished session
- see partial sessions that can be retried
- identify approximate creation time and basic session summary

This history should be limited in size to keep local storage manageable.

## 17. Testing Strategy

Testing should be layered.

### Unit tests

- prompt builders
- state transitions
- fallback rules
- local history read/write logic

### Integration tests

- successful script generation enters `script_ready`
- confirmation starts media generation
- visual failure yields `partial_ready` with fallback background
- voice failure preserves text results and supports retry
- page refresh restores generation progress

### End-to-end tests

- complete successful session creation and playback
- visual generation failure with successful fallback playback
- voice generation failure with retained script and retry path

External AI APIs should be mocked in automated tests. CI should not depend on live model variability.

## 18. Non-Functional Requirements

- generation progress must be understandable to end users
- mobile browser playback must be usable even though the product is Web-first
- animation must remain calm and low-stimulation
- the app should degrade gracefully under partial upstream failure
- first version should prioritize reliability over advanced customization

## 19. Open Planning Constraints

These are not unresolved product decisions; they are implementation planning constraints:

- exact GLM endpoints and SDK shape must be verified during implementation
- final choice of temporary server-side task storage can be lightweight for MVP
- final media hosting approach can start simple as long as the abstraction is isolated

None of these block implementation planning.

## 20. Planning Readiness

This spec is intentionally scoped to a single MVP:

- one platform
- one primary user journey
- one language
- one main use case
- one local persistence model
- one generation architecture with explicit fallback behavior

It is ready to move into an implementation plan.
