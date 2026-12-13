# Test report

Version 0.1.1, 13 December 2026.

**Environment:** Windows 11 Pro, Node.js 24.15.0, Microsoft Edge 159 (headless, driven by Playwright 1.66). The production build was served locally under `/isledesk/`, the same path GitHub Pages uses.

| Suite | 0.1.0 | 0.1.1 |
| --- | --- | --- |
| Unit tests (`npm test`) | 78 of 78 passed | 381 of 381 passed |
| Type check and build (`npm run build`) | Passed | Passed |
| Browser tests (`npm run test:browser`) | 24 of 24 passed | 30 of 30 passed |

Most new unit tests are single sentences checked against the keyword and fact rules.

**One unexplained browser failure.** A single run from an unpacked snapshot passed 29 of 30 browser tests. Its output was not kept, so the failing test is unknown. Twelve more full runs from fresh copies and 500 repeated single tests all passed. One test added in 0.1.1 had a timing weakness, which is now fixed, but nothing shows that it was the cause. Automatic retries are off, so a repeat would be visible.

## Tests that failed on purpose or by blind design

Passing tests written next to the rules says little about new wording. These lists were written without looking at the rules:

| What | First-run result | Consequence |
| --- | --- | --- |
| Emergency messages, list 1 | 3 of 30 marked urgent | Rules extended by concept; list now used as regression tests |
| Emergency messages, [list 2](evaluations/emergency-misses.json) | **0 of 30 marked urgent** | Rules left alone. Keywords cannot be relied on, so the page always shows emergency numbers |
| Correct translations, [20 texts](evaluations/checker-blind-run.json) | 8 kept, 10 unclear, 2 wrongly changed | Two gaps fixed |
| Wrong translations, 20 texts | 6 changed, 10 unclear, 4 wrongly kept | Two gaps fixed; two remain |

## Cases

| ID | Expected | Actual | Result | Evidence |
| --- | --- | --- | --- | --- |
| T001 | Chinese interface loads | Title, heading and `lang="zh-CN"` correct | Pass | `e2e`, [screenshot](docs/screenshots/home-zh.png) |
| T002 | English interface loads | Title, heading and `lang="en"` correct | Pass | `e2e`, [screenshot](docs/screenshots/home-en.png) |
| T003 | Russian interface loads | Title, heading and `lang="ru"` correct | Pass | `e2e`, [screenshot](docs/screenshots/home-ru.png) |
| T004 | Language switch keeps choices | All inputs unchanged after ru, zh, en | Pass | `e2e` |
| T005 | 2-day plan | 2 days, arrival to departure | Pass | `e2e`, unit |
| T006 | 3-day plan | 3 days, arrival to departure | Pass | `e2e`, unit |
| T007 | 5-day plan | 5 days, arrival to departure | Pass | `e2e`, unit |
| T008 | 7-day plan | 7 days, arrival to departure | Pass | `e2e`, unit |
| T009 | Plan length matches input | True for all 2,048 input combinations | Pass | unit |
| T010 | Medical questions suggest a doctor | True for the tested wording in three languages. Other wording can be missed | Pass, with limits | `e2e`, unit |
| T011 | Unconfirmed prices not shown as prices | All 12 listings show "Not confirmed"; no amounts in planner or directory | Pass | `e2e`, unit |
| T012 | No false booking success | Notice present in page and brief in all languages | Pass | `e2e`, unit |
| T013 | Copy brief | Clipboard equals the visible brief; download matches too | Pass | `e2e` |
| T014 | No horizontal overflow on phones | None at 320, 375 and 768 px in three languages | Pass | `e2e` |
| T015 | Desktop layout | No overflow or clipping at 1024, 1366 and 1920 px | Pass | `e2e`, screenshots read by eye |
| T016 | Long Russian text fits | No clipped text at any tested width | Pass | `e2e` |
| T017 | No console errors | None in three languages | Pass | `e2e` |
| T018 | Assets load under a subpath | All requests succeeded under `/isledesk/` | Pass | `e2e`, local server |
| T019 | No secrets in the repository | No matches in the search below | Pass | Pattern search of all tracked text files |
| T020 | No health data collected | Only the language setting is stored; no cookies | Pass | `e2e` |
| T021 | Works offline after loading | Planning, language switch and suggestions work | Pass | `e2e` |
| T022 | README links and steps work | Install, test and build work from an unpacked snapshot. Public links not checked | Partial | Local copy |
| R01 | Reported emergencies (P1-01) show only the emergency message | True for all five | Pass | `e2e`, unit |
| R02 | Emergency numbers stay visible for unrecognised emergencies | True for 12 known misses in three languages | Pass | `e2e` |
| R03 | Numbers match as whole values (P1-02) | Every digit group in every reference was changed in up to four ways; none was accepted | Pass | unit |
| R04 | Contradictions outweigh accepted wording (P1-02) | A confirmed visit with a pending payment is marked changed | Pass | unit |
| R05 | поезд and поездка are told apart (P2-01) | Train tickets suggest transport, trip plans suggest the itinerary | Pass | unit |
| R06 | Equivalent wording (P2-02) | The reported sentence is kept; 33 other correct wordings are never marked changed | Pass | unit |

**Accessibility:** axe found no WCAG 2.1 A or AA violations in any language, including the question form and the emergency message. Automated checks cover only part of WCAG. Keyboard use was tested for the map and the radio groups.

**Secret review (T019):** tracked text files were searched for common key formats, private key headers, email addresses and local user paths.

## Problems found and fixed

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

## Not run

- Deployment on GitHub Pages and links that depend on it
- The GitHub Actions workflow
- Firefox, Safari and physical phones
- Screen readers
- Review of the Russian text by an independent reader
- Any evaluation of an AI model
