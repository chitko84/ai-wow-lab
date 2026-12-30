# Verification

Environment: Linux, Node.js 24.19.0, npm 11.9.0, Next.js 16.4.0. Playwright 1.56.1 with Chromium 141 and software WebGL rendering. No real provider credentials or physical camera/microphone were used.

## Completed checks

- `npm test`: **15 tests passed** (9 model/export/catalog tests and 6 provider-boundary tests).
- `npm run build`: **passed**, including strict TypeScript validation. Both main pages prerender; `/api/ai` remains a server route.
- `npm run test:e2e`: **7 core browser tests passed**; the optional external-model test is skipped unless `LIVE_MODELS=1` is set.
- Both pages, all 13 playground modules, reset controls, character state controls, hologram/orb toggles, chat persistence, agent plan/execution, onboarding, forecast arithmetic, what-if input response, pasted-text summary, procedural image generation, report download, missing-key recovery, denied camera, unsupported speech, WebGL fallback, running twin, gesture manual controls and mobile navigation were exercised.
- Core command-center and full-catalog checks captured page exceptions and console errors: no unexpected errors.
- Desktop (1440×1080) and mobile (390×844) screenshots inspected. The mobile viewport has no horizontal overflow. Scroll-reveal sections are scrolled into view before capturing full-page screenshots.
- HTML export escapes user-provided markup. Provider tests use mocked responses for success/error paths; no live paid request was made.

## Integration limitation observed

An additional `LIVE_MODELS=1 npx playwright test models.spec.ts` run used Chromium's synthetic camera and attempted actual MediaPipe loading. The initial CDN runtime request returned `net::ERR_EMPTY_RESPONSE`. The application was changed to serve the version-matched MediaPipe WASM runtime locally through an installation script.

A second attempt successfully moved past that runtime dependency but the external Google model request also returned `net::ERR_EMPTY_RESPONSE`. Consequently, **successful live model inference is not verified in this environment**. This check is preserved as an opt-in integration test, rather than presented as a passing detection test. Camera errors are recoverable and release tracks. Physical camera accuracy, expression/gesture quality, browser speech service behavior, OCR model downloads and connected-provider success still require testing on the user's device/network.

## Fixes discovered during verification

- Corrected the provider route’s same-origin comparison to use the request Host header; Next.js can normalize `Request.url` to a different local hostname.
- Scoped error assertions to application alerts, excluding Next.js's route announcer.
- Added local WASM setup, differentiated model-loading errors and prevented stale cancelled camera initialization from tearing down a later session.
- Included digital-twin parameter history in reports, so changing inputs during a simulation is recorded alongside outputs.
- Added invalid-origin/non-object request validation and secret-safe provider-error tests.

## Manual verification checklist

1. Chrome/Edge on localhost: microphone permission → speak a question → hear the reply and observe approximate mouth timing.
2. Network able to reach Google model assets: camera object detection, visible blendshape estimation and two gesture actions.
3. Clear photo of English text: local Tesseract OCR, review text, summarize.
4. Configured provider: connected chat, text/speech translation, image generation; then exercise quota/timeout recovery.
5. Your own mobile device: touch orbit, camera permission, navigation and speech support.

The source archive deliberately excludes `node_modules`, `.next`, downloaded browser binaries, test traces and generated WASM copies. `npm ci` recreates dependencies and local WASM assets; `npm run build` recreates the verified production output.
