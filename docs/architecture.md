# Architecture

IsleDesk 0.2 is a static React and TypeScript page built with Vite. It has no server.

| Part | Where | Role |
| --- | --- | --- |
| Provider interface | `src/services/assistantProvider.ts` | What the interface asks of an assistant: suggest a topic for a question, build an itinerary, check a translation |
| Local rules | `src/services/localRuleProvider.ts`, `src/utils/` | The only implementation today |
| Trip links | `src/utils/tripLink.ts` | Writes a request or reply into the address and reads it back |
| Trip pages | `src/components/TripPage.tsx`, `ReplyForm.tsx` | What the coordinator and then the traveler sees |
| Text | `src/locales/*.json` | Every visible string. English sets the shape, so a missing key in Chinese or Russian fails the build |
| Listings | `src/data/services.ts` | Invented samples. Price, source and check date stay `null` |
| Evaluation | `evaluations/cases.json`, `binding-cases.json` | 30 short cases, three of them shown on the page, and 12 harder ones for a person to judge |

## Decisions that matter

**Plans hold IDs, not sentences.** `generateItinerary` returns values such as `taichi` or `placeNature.sanya`. Wording is looked up when the plan is shown. Switching language cannot lose a choice or change a fact, and the coordinator brief comes from the same data.

**A trip link is the whole trip.** There is no database, so the link has to carry everything. It lists the activity in every slot instead of the choices that led to it. If the rules change later, an old link still shows the plan that was sent. Codes for activities must never be reused or renamed, and a test opens a link from 0.2.0 to guard that.

**A link is untrusted input.** Every value is checked against a fixed list or range. If anything is unexpected, the page rejects the whole link, because half a trip could mislead. Replies must also agree with themselves: a pickup time next to "transfer not possible" is refused. The page cannot tell who made a link, and it says so.

**Coordinators answer with fixed choices.** A price must be marked as an estimate or final, and must say whether the transfer is included. Those are the details that get lost in translation. No answer means "booked", and whether a treatment suits someone is never put to a coordinator.

**The provider interface is async.** The rules don't need that, but a server-side model will. The interface can stay as it is when one is added.

**The public page accepts no typed questions.** Keywords miss most unusual descriptions of an emergency: in a blind test they caught none of 30. So the public build shows seven fixed examples and a notice with emergency numbers. A text box for testing the rules exists only in the internal build (`npm run dev:internal`). Vite leaves it out of the public files, and a browser test checks the shipped code. This is not access control: the source is public, and the internal build must not be deployed.

**Medical wording wins.** A question with a recognised medical term suggests a doctor, even if it also mentions hotels or transfers. Some harmless questions get that suggestion too, which is the safer mistake. Nothing is passed on to anyone.

**The fact check has three answers.** A missing match is not proof of an error, so it is reported as unclear and left to a person. A contradicting wording outweighs an accepted one. Even "kept" only means that no predefined difference was found, and the page says so: added fees or promises go unnoticed. Numbers in patterns are macros such as `<3>` or `<9:00>`, which match whole values only. A test rejects bare digits.

**Briefs and links contain no free text.** They are built only from form choices, dates and numbers, so nobody can type health details into them.

**Asset paths are relative.** The same build works at a domain root and under `/isledesk/` on GitHub Pages. Browser tests run under that path.

## Itinerary rules

1. Day 1 starts with arrival and check-in. The last day ends with packing and departure.
2. Interests take turns, and no activity appears twice.
3. A relaxed pace keeps all evenings and every second afternoon free.
4. When no suitable activity is left, the slot becomes free time.
5. The traveler's own swaps are applied last. Arrival, check-in, packing and departure cannot be swapped. If a later choice makes the rules pick the same activity elsewhere, the two trade places or the other slot becomes rest.
6. Items to confirm are derived from the plan, so they always match it.

The unit tests check these rules against all 2,048 combinations of trip length, destination, interests, pace and help options, and send 3,000 randomly edited trips through a link and back.
