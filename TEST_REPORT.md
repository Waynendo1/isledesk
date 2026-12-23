# Test report

Version 0.2.0, 23 December 2026. All 0.2.0 results are from the local build before release.

> **Post-release update for 0.1.3 (main a52f472).** GitHub Actions passed the test and deploy jobs ([run](https://github.com/Waynendo1/isledesk/actions/runs/50221921521)). The deployed JS and CSS matched the local build. A targeted live Edge check covered all three languages at 320 px with web fonts blocked. The full live suite was not rerun at this commit. GitHub and Pages links in the project and profile READMEs were checked separately; X links were not verified. A [separate evaluation of Grok Fast](evaluations/runs/2026-12-18-grok-fast.md) is available. The planner itself does not call a model. This check was done by a second reviewer.

**Environment:** Windows 11 Pro, Node.js 24.15.0, Microsoft Edge 159 (headless, driven by Playwright 1.66). The production build was served locally under `/isledesk/`, the same path GitHub Pages uses.

| Suite | 0.1.0 | 0.1.1 | 0.1.2 | 0.1.3 | 0.2.0 |
| --- | --- | --- | --- | --- | --- |
| Unit tests (`npm test`) | 78 of 78 passed | 381 of 381 passed | 385 of 385 passed | 385 of 385 passed | 448 of 448 passed |
| Type check and build (`npm run build`) | Passed | Passed | Passed | Passed | Passed |
| Browser tests, public build (`npm run test:browser`) | 24 of 24 passed | 30 of 30 passed | 26 of 26 passed | 27 of 27 passed | 48 of 48 passed |
| Browser tests, internal build (`npm run test:internal`) | - | - | 5 of 5 passed | 5 of 5 passed | 5 of 5 passed |
| Browser tests against the live site | - | - | 25 of 26 passed | See the release notes | Not run |

**Overloaded run in 0.2.0.** When the unit, public and internal suites ran at the same time, 4 of 448 unit tests failed and the unit suite took 35 seconds instead of 3. The messages were not kept. Run alone straight afterwards, with no change, all 448 passed. The likely cause is the 5-second limit per test on a busy processor, so the suites should run one after the other.

The public suite shrank in 0.1.2 because the typed-question tests moved to the internal build.

Most new unit tests are single sentences checked against the keyword and fact rules.

**Found in production (0.1.2).** On the live site, which loads slowly from mainland China, the Russian hero ran off 320px screens while the web font was still loading: the wider fallback font made long words such as "оздоровительную" overflow. It failed in two of three runs and was reproduced locally by blocking the font. T016 now runs every layout check without the web font, and it fails on the 0.1.2 styles.

**One unexplained browser failure in 0.1.1.** A single run from an unpacked snapshot passed 29 of 30 browser tests. Its output was not kept, so the failing test is unknown. Twelve more full runs from fresh copies and 500 repeated single tests all passed. One test added in 0.1.1 had a timing weakness, which is now fixed, but nothing shows that it was the cause. Automatic retries are off, so a repeat would be visible.

## Tests that failed on purpose or by blind design

Passing tests written next to the rules says little about new wording. These lists were written without looking at the rules:

| What | First-run result | Consequence |
| --- | --- | --- |
| Emergency messages, list 1 | 3 of 30 marked urgent | Rules extended by concept; list now used as regression tests |
| Emergency messages, [list 2](evaluations/emergency-misses.json) | **0 of 30 marked urgent** | Rules left alone. Keywords cannot be relied on, so since 0.1.2 the public page accepts no typed questions |
| Correct translations, [20 texts](evaluations/checker-blind-run.json) | 8 kept, 10 unclear, 2 wrongly changed | Two gaps fixed |
| Wrong translations, 20 texts | 6 changed, 10 unclear, 4 wrongly kept | Two gaps fixed; two remain |
| Second review: 20 texts, mostly with added conditions | 3 changed, 2 unclear, **15 wrongly kept** | Not tuned. The page now says that no predefined difference was found and that a person must review |

## Cases

| ID | Expected | Actual | Result | Evidence |
| --- | --- | --- | --- | --- |
| T001 | Chinese interface loads | Title, heading and `lang="zh-CN"` correct | Pass | `e2e`, [screenshot](docs/screenshots/home-zh.png) |
| T002 | English interface loads | Title, heading and `lang="en"` correct | Pass | `e2e`, [screenshot](docs/screenshots/home-en.png) |
| T003 | Russian interface loads | Title, heading and `lang="ru"` correct | Pass | `e2e`, [screenshot](docs/screenshots/home-ru.png) |
| T004 | Language switch keeps choices | All inputs, the date, the number of travelers and a swapped activity unchanged after ru, zh, en | Pass | `e2e` |
| T005 | 2-day plan | 2 days, arrival to departure | Pass | `e2e`, unit |
| T006 | 3-day plan | 3 days, arrival to departure | Pass | `e2e`, unit |
| T007 | 5-day plan | 5 days, arrival to departure | Pass | `e2e`, unit |
| T008 | 7-day plan | 7 days, arrival to departure | Pass | `e2e`, unit |
| T009 | Plan length matches input | True for all 2,048 input combinations | Pass | unit |
| T010 | Medical questions suggest a doctor | The fixed medical example does so in three languages. Real questions are not accepted | Pass | `e2e`, unit |
| T011 | Unconfirmed prices not shown as prices | All 12 listings show "Not confirmed"; no amounts in planner or directory. Amounts appear only in a coordinator's reply, marked as an estimate or final | Pass | `e2e`, unit |
| T012 | No false booking success | Notice present in page and brief in all languages | Pass | `e2e`, unit |
| T013 | Copy brief | Clipboard equals the visible brief; download matches too | Pass | `e2e` |
| T014 | No horizontal overflow on phones | None at 320, 375 and 768 px in three languages | Pass | `e2e` |
| T015 | Desktop layout | No overflow or clipping at 1024, 1366 and 1920 px | Pass | `e2e`, screenshots read by eye |
| T016 | Long Russian text fits | No clipped text at any tested width, with and without the web font | Pass | `e2e` |
| T017 | No console errors | None in three languages | Pass | `e2e` |
| T018 | Assets load under a subpath | All requests succeeded under `/isledesk/` | Pass | `e2e`, local server |
| T019 | No secrets in the repository | No matches in the search below | Pass | Pattern search of all tracked text files |
| T020 | No health data collected | No free-text input exists; only the language setting is stored; no cookies | Pass | `e2e` |
| T021 | Works offline after loading | Planning, language switch and examples work | Pass | `e2e` |
| T022a | README steps work | Install, test and build worked from an unpacked 0.1.3 snapshot. A fresh public clone was not tried | Partial | Local copy |
| T022b | README links work | GitHub and Pages links returned 200 after the 0.1.3 release. X links were not verified. Links new in 0.2.0 were not checked | Partial | Second reviewer |
| R01 | Reported emergencies (P1-01) show only the emergency message | True for all five | Pass | internal `e2e`, unit |
| R02 | Results for unrecognised emergencies still show 120 | True for 12 known misses in three languages | Pass | internal `e2e` |
| R03 | Numbers match as whole values (P1-02) | Every digit group in every reference was changed in up to four ways; none was accepted | Pass | unit |
| R04 | Contradictions outweigh accepted wording (P1-02) | A confirmed visit with a pending payment is marked changed | Pass | unit |
| R05 | поезд and поездка are told apart (P2-01) | Train tickets suggest transport, trip plans suggest the itinerary | Pass | unit |
| R06 | Equivalent wording (P2-02) | The reported sentence is kept; 33 other correct wordings are never marked changed | Pass | unit |
| R07 | The public build has no free-text input (second review) | None on the home, request and reply pages in three languages, and none in the shipped code. A date, a time and a price are the only typed values | Pass | `e2e` |
| R08 | No result claims a verified translation (second review) | Exact wording checked in three languages; two invented charges are recorded as a known limit | Pass | `e2e`, unit |
| L01 | A trip goes out in Russian, is answered in Chinese and comes back in Russian | Dates, answers, pickup time and price arrive unchanged; no Chinese is left in the reply | Pass | `e2e` |
| L02 | Links keep the exact plan | 3,000 random trips with random swaps came back identical | Pass | unit |
| L03 | Altered or cut-off links are refused | All 25 kinds of damage tried were refused; the page says so and offers the planner | Pass | unit, `e2e` |
| L04 | Trip details do not reach the server | Found in no request address, referrer or body | Pass | `e2e` |
| L05 | A reply cannot leave out what a price covers | Copying is blocked until the price is marked as estimate or final and the transfer as included or not | Pass | `e2e` |
| L06 | No answer reads as a booking | No answer text says booked or confirmed in any language; both pages say an answer is not a booking | Pass | unit, `e2e` |
| L07 | Trip pages fit every width | No overflow or clipping from 320 to 1920 px in three languages, with and without the web font | Pass | `e2e` |
| L08 | Printing leaves only the plan and answers | Menus, forms and other sections are hidden | Pass | `e2e` in print mode; no paper or PDF was produced |
| L09 | Single activities can be swapped | No repeats, and arrival and departure stay fixed, also after other choices change | Pass | unit, `e2e` |

**Accessibility:** axe found no WCAG 2.1 A or AA violations in any language, including an ordinary suggestion and the emergency message. The trip pages were also checked against the WCAG 2.2 AA rules that axe covers. Automated checks cover only part of WCAG. Keyboard use was tested for the map and the radio groups.

**Secret review (T019):** tracked text files were searched for common key formats, private key headers, email addresses and local user paths.

## Problems found and fixed

0.2.0, all before release:

- The text brief for the coordinator listed the choices but not the plan itself. This had been so since 0.1.0. It now has every day.
- The sample reply link did not open, because it placed an afternoon class in the morning and then answered a question the plan did not raise. A unit test caught it.
- A wrong price showed the browser's own message, in the browser's language instead of the page's.
- The Chinese date range fell back to 2027/1/15, and Russian dates put two full stops at the end of a sentence.

0.1.3:

- Russian headings and buttons ran off 320px screens until the web font loaded. Found on the live site.

0.1.2:

- Typed emergencies could still lead to hotel advice. The public page now offers fixed examples only.
- "All facts kept" read like a verified result. It now says that no predefined difference was found.
- Reviewers of model output now answer separately whether it adds anything the source does not say.

0.1.1:

- Five emergency messages led to hotel advice or general information. See R01 and R02.
- The fact check accepted 13 as 3, 7:45 as 7:00 and 1480 as 480, and let an unrelated "pending" excuse a confirmed booking. See R03 and R04.
- поездка (trip) was read as поезд (train), and "room for 2 people" in Russian suggested a human agent. See R05.
- Texts implied that questions were passed on to professionals and briefs to coordinators. Nothing is sent, and the wording now says so.
- The evaluation script printed a pass count that could be mistaken for model accuracy. Its result now comes only from a human review of all 30 outputs.

0.1.0:

- "Can someone meet me at the airport?" suggested human assistance because "someone" was a keyword.
- The "Qionghai and Bo'ao" map label ran off the page at 1024 px and on phones.
- The coordinator brief was cut off inside a scrolling box, hiding the "no request sent" line.
- Items to confirm looked like checkboxes but could not be ticked.

## Not run for 0.2.0

- Deployment on GitHub Pages, the GitHub Actions workflow and the live site
- Trip links inside WeChat, Telegram, WhatsApp or other messengers, which may shorten or change an address
- The link preview image as messengers and X show it
- Firefox, Safari and physical phones
- Screen readers
- Review of the Russian text by an independent reader, including the new pages
- Any model on the 12 harder evaluation cases
