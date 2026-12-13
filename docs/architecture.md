# Architecture

IsleDesk 0.1 is a static React and TypeScript page built with Vite. It has no server.

| Part | Where | Role |
| --- | --- | --- |
| Provider interface | `src/services/assistantProvider.ts` | What the interface asks of an assistant: classify a question, build an itinerary, check a translation |
| Local rules | `src/services/localRuleProvider.ts`, `src/utils/` | The only implementation today |
| Text | `src/locales/*.json` | Every visible string. English sets the shape, so a missing key in Chinese or Russian fails the build |
| Listings | `src/data/services.ts` | Invented samples. Price, source and check date stay `null` |
| Evaluation | `evaluations/cases.json` | 30 cases. The page shows three of them |

## Decisions that matter

**Plans hold IDs, not sentences.** `generateItinerary` returns values such as `taichi` or `placeNature.sanya`. Wording is looked up when the plan is shown. Switching language cannot lose a choice or change a fact, and the coordinator brief comes from the same data.

**The provider interface is async.** The rules don't need that, but a server-side model will. The interface can stay as it is when one is added.

**Medical wording wins.** A question with any medical term goes to a qualified professional, even if it also mentions hotels or transfers. This sends some harmless questions to a person, which is the safer mistake.

**The brief excludes free text.** It is built only from form choices. Anything typed into the question box stays out, because people may include health details.

**Asset paths are relative.** The same build works at a domain root and under `/isledesk/` on GitHub Pages. Browser tests run under that path.

## Itinerary rules

1. Day 1 starts with arrival and check-in. The last day ends with packing and departure.
2. Interests take turns, and no activity appears twice.
3. A relaxed pace keeps all evenings and every second afternoon free.
4. When no suitable activity is left, the slot becomes free time.
5. Items to confirm are derived from the plan, so they always match it.

The unit tests check these rules against all 2,048 combinations of trip length, destination, interests, pace and help options.
