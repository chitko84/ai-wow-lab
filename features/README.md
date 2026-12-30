# Feature directory

`registry.ts` is the canonical directory of all 25 experiments, including route, category, mode and discovery text. Shared implementations avoid 25 copies of the same controls.

| Feature IDs | Implementation |
|---|---|
| 1 character, 3 avatar, 4 orb, 7 analytics, 11 hologram | `command-center.tsx`, `../components/scene.tsx` |
| 2 voice, 15 navigation, 20 chat | `conversation.tsx`, `../components/shell.tsx`, `../lib/speech.ts` |
| 5 agent, 12 recommendations, 19 onboarding | `intelligence.tsx` |
| 6 cinematic motion | `command-center.tsx`, `playground.tsx`, `../app/globals.css` |
| 8 vision, 10 expression, 21 gestures | `perception.tsx` |
| 9 translation, 14 scanner, 16 image | `language.tsx`, `../app/api/ai/route.ts` |
| 13 world, 17 twin, 18 prediction, 22 map, 23 what-if, 24 explainability | `simulations.tsx`, `../lib/models.ts`, `../components/scene.tsx` |
| 25 report | `report.tsx`, `../lib/report.ts` |

The command center exposes 12 entries in its capability index. The playground exposes the other 13 as searchable, categorized workspaces with reset and expand controls. API and model download dependencies are explicit in each workspace. See `../FEATURE_COMPLETION.md` for the complete six-column status matrix.
