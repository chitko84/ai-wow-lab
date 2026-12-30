# AI WOW LAB

A local-first, two-page Next.js laboratory with a procedural 3D companion, conversational interfaces, browser perception, and transparent simulation models.

## Run locally

Install **Node.js 22 LTS or newer**, then open a terminal in this folder:

```sh
npm ci
npm run dev
```

Open **http://localhost:3000**. Use localhost rather than opening files directly; camera access requires localhost or HTTPS. The project has exactly two main pages: `/` and `/playground`.

The command center, 3D scenes, local chat demo, bounded agent, recommendations, simulations, report export, and procedural image demo work without API credentials. Camera/OCR modules additionally download models; browser speech depends on browser support.

### Optional provider configuration

Copy `.env.example` to `.env.local` and add your API key. On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

On macOS/Linux:

```sh
cp .env.example .env.local
```

Restart Next.js after editing. Select **Connected AI** in chat or **Connected image provider** in Image studio. Translation always requires the configured chat provider. This project uses OpenAI-compatible `/chat/completions` and `/images/generations` endpoints. A compatible provider must support the chosen model and request fields. Set `OPENAI_BASE_URL`, `OPENAI_MODEL`, and `OPENAI_IMAGE_MODEL` as needed. Image generation optionally uses a separate `IMAGE_BASE_URL`/`IMAGE_API_KEY`. No key uses a `NEXT_PUBLIC_` prefix.

The included default model names are configurable examples. Provider availability, permissions, billing and model compatibility must be checked on your account. No paid provider request was made during development.

## What to try first

1. Wave to NOVA, toggle holographic mode, then switch to the orb. Drag to orbit and scroll to zoom.
2. Ask “What can I explore?” in the labeled local demo. Enable spoken replies to see speech-duration-based mouth movement.
3. Preview and run the agent’s example plan. Ask it to “clear history” to see its confirmation gate.
4. Open Forecast studio, enter `2,4,6,8`, and see future values `10,12,14,16`. Save the run.
5. Run the Digital twin, adjust inputs, pause, and save. In Model microscope, inspect the exact energy contributions.
6. Open Lab report and download an HTML notebook with the saved inputs, outputs and charts. Open the HTML and print to PDF if desired.

## Devices and privacy

- **Camera vision:** EfficientDet Lite0 runs in-browser through MediaPipe. Start explicitly requests camera permission and downloads model weights; its WASM runtime is served locally. Frames are not uploaded or retained.
- **Expression lens:** Face Landmarker displays blendshape coefficients, not emotional states or psychological inferences. No camera result is persisted.
- **Gestures:** Hand Landmarker uses wrist position for rotation and thumb/index distance for pinch-to-select. Release before pinching again. A slider and station buttons work without a camera.
- **Speech:** Uses the browser’s recognition/synthesis APIs. Recognition is sequential, not a live translation stream. Browser vendors may process recognition audio remotely. Firefox and some mobile browsers may not expose recognition. Text input remains usable.
- **OCR:** Tesseract.js downloads English language data. Only PNG/JPEG/WebP/TXT, maximum 8 MB; extracted text is capped at 50,000 characters. PDFs and DOCX are intentionally rejected. Uploaded bytes stay in the browser. The summary algorithm is extractive and local.
- **Connected AI:** Only explicit Send/Translate/Generate actions send text to the configured server-side provider. Chat sends the current visible conversation. No camera frame or uploaded document is sent to the provider.
- **Persistence:** Up to 100 experiment runs and 40 chat messages are saved in localStorage. This is not encrypted storage. Translation text and document summaries can be present in the local history and exported report. Clear chat separately; the agent can clear experiment history after confirmation.
- **Network downloads:** MediaPipe WASM is version-pinned to 0.10.32 and copied from the installed dependency by `postinstall`, then served locally. If you install with `--ignore-scripts`, run `node scripts/prepare-vision.mjs` manually. Google model URLs use their published `latest` assets; model downloads can change independently. Tesseract uses its default worker/language CDN. Offline model/OCR use requires vendoring the remaining model assets and updating their paths.

## Production and tests

```sh
npm run typecheck
npm test
npm run build
npm start
```

Browser tests start the production server automatically (build first):

```sh
npx playwright install chromium
npm run test:e2e
```

On Linux, Playwright may additionally require `npx playwright install --with-deps chromium`. Test assumptions: no provider key, port 3000 available, ability to launch Chromium. Tests check both pages, every playground workspace, character controls, persistence, agent plans, onboarding, model outputs, report downloads, missing credentials, permission denial, unavailable speech/WebGL, and mobile navigation. Real hardware and paid-provider success remain manual verification steps. An optional `LIVE_MODELS=1 npx playwright test models.spec.ts` check runs real model inference against Chromium’s synthetic camera (macOS/Linux syntax). It requires external model downloads and does not measure detection accuracy.

## Source map

| Path | Responsibility |
|---|---|
| `app/page.tsx`, `app/playground/page.tsx` | The two main routes |
| `app/api/ai/route.ts` | Server-only provider gateway; input bounds, timeout, safe errors, same-origin check |
| `app/globals.css` | Responsive theme, focus states, layout and reduced-motion CSS |
| `components/scene.tsx` | Lazy-loaded React Three Fiber robot/orb/analytics/world/globe scenes |
| `components/provider.tsx` | Shared character state, persistent chat and experiment history |
| `components/shell.tsx` | Navigation, global speech navigation, 3D quality control |
| `components/ui/button.tsx` | shadcn-style Radix Slot/CVA button primitive |
| `features/registry.ts` | Canonical catalog of all 25 capabilities |
| `features/command-center.tsx` | Character controls, analytics and feature index |
| `features/conversation.tsx` | Persistent local/connected chat and voice interaction |
| `features/intelligence.tsx` | Bounded agent, explainable recommendations, onboarding |
| `features/playground.tsx` | Search/category interface and lazy-loaded expandable workspaces |
| `features/perception.tsx` | Real camera inference and gesture actions; teardown releases tracks/models |
| `features/language.tsx` | Translation, OCR/summary and image generation/demo |
| `features/simulations.tsx` | World/map, digital twin, forecasts, what-if/explanations |
| `features/report.tsx`, `lib/report.ts` | Downloadable HTML/JSON, charts and escaped user content |
| `lib/models.ts` | Explicit mathematical models |
| `lib/speech.ts`, `lib/ai-client.ts` | Browser speech and timeout-aware provider client |
| `tests/` | Unit and Playwright tests |
| `scripts/prepare-vision.mjs` | Copies version-matched WASM assets locally after npm install |

See **FEATURE_COMPLETION.md** for the 25-row status matrix and **DEVELOPMENT_LOG.md** for stage checks. The procedural 3D assets are original geometry, so no downloaded model license is required. Dependency licenses remain with their authors; see `THIRD_PARTY.md`.

## Boundaries

This is a single-user local development application, not a public multi-tenant service. Before exposing a key-backed instance publicly, add authentication, durable rate limits, a request quota and provider spend controls. The same-origin check is a browser safeguard, not authentication. There is no cloud backend, database, account system, live geographic telemetry, phoneme-level lip sync or general-purpose autonomous agent.

Motion for React handles transitions; GSAP is intentionally omitted because a second animation engine is unnecessary. Recharts provides plots; Radix Dialog and a customized shadcn-style Button provide interface primitives. The app lazy-loads 3D, perception, language, simulation and export workspaces. Turning off high-quality 3D reduces pixel ratio and anti-aliasing; it does not disable interaction. WebGL creation/context loss has a text fallback, with manual controls preserved.
