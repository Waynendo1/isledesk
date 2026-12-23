# IsleDesk

**Across languages. Closer to care.**

IsleDesk is a multilingual planner for wellness trips to Hainan, China. A traveler builds a day-by-day plan in Chinese, English or Russian and sends it as one link. The coordinator opens it in their own language, marks what can be arranged and sends a link back. The traveler reads the answers in theirs.

[Live demo](https://waynendo1.github.io/isledesk/) · [中文说明](README.zh-CN.md) · [Test report](TEST_REPORT.md)

![IsleDesk home page in English, with a map of Hainan for choosing a destination](docs/screenshots/home-en.png)

> **Status:** early independent prototype. Plans come from fixed rules, every listing is an invented sample, and no AI model is connected. Grok integration is planned and has not been built.

## The problem

One wellness trip can involve a hotel, a driver, an interpreter and several venues. They often work in different languages and confirm things separately. Details get lost on the way: a date shifts, an estimate becomes a price, or "not confirmed yet" turns into "confirmed".

## How the link works

1. The traveler plans the trip and copies a link.
2. The coordinator opens it and answers each item: can be arranged, not possible, or still checking. They can add a pickup time and a price, which must be marked as an estimate or final.
3. The coordinator copies a reply link and sends it back.

The link carries fixed codes, dates and numbers, never sentences. Each page words them in the reader's language, so there is nothing to mistranslate on the way. Everything sits after the `#` in the address, which browsers do not send to the web server. Anyone who has the link can read it.

![A sample reply in English: rooms can be arranged, the interpreter is still being checked, and the price is an estimate](docs/screenshots/reply-en.png)

An answer is not a booking, and IsleDesk does not check who wrote it. Both pages say so.

## What works today

- **Three full interfaces.** Switching between Chinese, English and Russian keeps every choice.
- **Trip planner.** Plans for 2, 3, 5 or 7 days by destination, interests, pace, arrival date and number of travelers. Single activities can be swapped.
- **Trip links.** A request and a reply, each in the reader's language.
- **Text brief and print view.** The same facts as text in any of the three languages, or as a page to print or save as PDF. IsleDesk sends nothing, and the brief says so.
- **Service directory.** Twelve sample listings in six categories. Unknown prices and availability are shown as not confirmed.
- **Contact examples.** Seven fixed questions show who could help, such as a driver, an interpreter or a doctor. The section lists local emergency numbers. It does not recognise real requests, and no question is passed on to anyone.
- **Fact check.** Looks for changed dates, times, amounts and booking states in a translation. It compares predefined wording only, so a person still has to read every translation.

| Planner | Fact check |
| --- | --- |
| ![Three-day plan with items to confirm and a brief in Chinese](docs/screenshots/planner-en.png) | ![Fact check showing that a translation wrongly claims a confirmed visit](docs/screenshots/fact-check-en.png) |

Chinese, Russian and mobile views are in [docs/screenshots](docs/screenshots).

## Why a model like Grok

Fixed answers cover the common questions. They can't read a free-form message in Russian and pass it on in Chinese without changing its meaning. That is the job planned for Grok, along with answers grounded in verified service records and structured itineraries. See the [integration plan](docs/grok-integration.md).

The repository already contains test material for that job: [30 multilingual cases](evaluations/cases.json) covering dates, prices, booking states, sources, escalation, constraints and missing information. A pattern checker sorts outputs for a reader, and a person decides whether each one is correct. **One model run is published:** [Grok in Fast mode, 2026-12-18](evaluations/runs/2026-12-18-grok-fast.md). A reader judged all 30 outputs correct, which mostly shows that these short messages are too easy. It is one run, not a benchmark. A harder set of [12 messages](evaluations/binding-cases.json) checks whether each time, price and status stays attached to the right thing. No model has been run on it yet. The [methodology](evaluations/methodology.md) shows how often the checker itself is wrong.

## Run it

You need Node.js 22.18 or newer. No API key or account is required.

```sh
git clone https://github.com/Waynendo1/isledesk.git
cd isledesk
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests, including the evaluation self-check |
| `npm run build` | Type check and production build |
| `npm run test:browser` | Browser tests against the public build. Uses Microsoft Edge; set `BROWSER_CHANNEL=chromium` to use Playwright's browser |
| `npm run test:internal` | Builds and tests an internal version with a text box for trying the keyword rules. It is never deployed |

## How it fits together

```mermaid
flowchart LR
  UI["Interface in zh, en, ru"] --> API["AssistantProvider"]
  API --> Rules["LocalRuleProvider (today)"]
  API -.-> Grok["Server-side Grok provider (planned)"]
  Rules --> Plan["Itinerary as language-neutral IDs"]
  Plan --> UI
  Plan --> Link["Trip link: request, then reply"]
  Link --> UI
  Plan --> Brief["Text brief in any language"]
```

Plans are stored as IDs and worded only when shown, so a language switch cannot change a fact. More in [docs/architecture.md](docs/architecture.md).

## Limits

- The contact section only demonstrates fixed examples. The keyword rules behind it recognised none of [30 emergency messages](evaluations/emergency-misses.json) in a blind test, so the public page accepts no typed questions. Never rely on this page in an emergency.
- The fact check cannot see a fee or promise that a translation adds. In one review, 15 of 20 texts with mostly invented conditions raised no flag.
- Bookings, payments, accounts and live staff do not exist in this version.
- A trip link is not signed or encrypted. Someone who edits it can change the answers, so agree on anything important in writing.
- Links have not been tested in messenger apps or on physical phones.
- The Russian text has not been reviewed by a native speaker or a professional translator.

## Responsible design

IsleDesk gives no diagnosis or treatment advice. Choices stay in the browser, and only the language setting is saved. Details are in [docs/privacy.md](docs/privacy.md). The project is not affiliated with any hotel, clinic or tour operator.

## Author

Built by Waynendo, an AI product builder in Hainan: [@Waynendo1 on X](https://x.com/Waynendo1). Built with the help of AI coding tools.

Code is available under the [MIT License](LICENSE). The Onest font is licensed under the SIL Open Font License 1.1.
