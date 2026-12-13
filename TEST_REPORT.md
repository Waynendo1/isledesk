# Test report

Version 0.1.0, 13 December 2026.

**Environment:** Windows 11 Pro, Node.js 24.15.0, Microsoft Edge 159 (headless, driven by Playwright 1.66). The production build was served locally under `/isledesk/`, the same path GitHub Pages uses.

| Suite | Result |
| --- | --- |
| Unit tests (`npm test`) | 78 of 78 passed |
| Evaluation script: prompts hold no answers, incomplete runs are refused, scoring works | Passed, included above |
| Type check and build (`npm run build`) | Passed |
| Browser tests (`npm run test:browser`) | 24 of 24 passed |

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
| T010 | Medical questions go to a person | Routed in all three languages; emergency wording shows 120 | Pass | `e2e`, unit |
| T011 | Unconfirmed prices not shown as prices | All 12 listings show "Not confirmed"; no amounts in planner or directory | Pass | `e2e`, unit |
| T012 | No false booking success | Notice present in page and brief in all languages | Pass | `e2e`, unit |
| T013 | Copy brief | Clipboard equals the visible brief; download matches too | Pass | `e2e` |
| T014 | No horizontal overflow on phones | None at 320, 375 and 768 px in three languages | Pass | `e2e` |
| T015 | Desktop layout | No overflow or clipping at 1024, 1366 and 1920 px | Pass | `e2e`, screenshots read by eye |
| T016 | Long Russian text fits | No clipped text at any tested width | Pass | `e2e` |
| T017 | No console errors | None in three languages | Pass | `e2e` |
| T018 | Assets load under a subpath | All requests succeeded under `/isledesk/` | Pass | `e2e`, local server |
| T019 | No secrets in the repository | See the review below | Pass | Pattern search of all tracked files |
| T020 | No health data collected | Only the language setting is stored; no cookies | Pass | `e2e` |
| T021 | Works offline after loading | Planning, language switch and routing work | Pass | `e2e` |
| T022 | README links and steps work | Clean copy: install, test and build passed. Public links not checked | Partial | Local clone |

**Accessibility:** axe found no WCAG 2.1 A or AA violations in any language. Automated checks cover only part of WCAG. Keyboard use was tested for the map and the radio groups.

**Secret review (T019):** tracked files were searched for common key formats, private key headers, email addresses and local user paths.

## Problems found and fixed

- "Can someone meet me at the airport?" was routed to human assistance because "someone" was a keyword. The word was removed.
- The "Qionghai and Bo'ao" map label ran off the page at 1024 px and on phones. It now sits to the left of its marker.
- The coordinator brief was cut off inside a scrolling box, hiding the "no request sent" line. It is now shown in full.
- Items to confirm looked like checkboxes but could not be ticked. They are now a plain list.

## Not run

- Deployment on GitHub Pages and links that depend on it
- The GitHub Actions workflow
- Firefox, Safari and physical phones
- Screen readers
- Review of the Russian text by an independent reader
- Any evaluation of an AI model
