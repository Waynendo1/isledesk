# IsleDesk

**Across languages. Closer to care.**

IsleDesk is a multilingual planner for wellness trips to Hainan, China. A traveler makes a few choices in Chinese, English or Russian. IsleDesk returns a day-by-day plan, a list of what still needs confirming, and a brief that a local coordinator can read in their own language.

[Live demo](https://waynendo1.github.io/isledesk/) · [中文说明](README.zh-CN.md) · [Test report](TEST_REPORT.md)

![IsleDesk home page in English, with a map of Hainan for choosing a destination](docs/screenshots/home-en.png)

> **Status:** early independent prototype. Plans come from fixed rules, every listing is an invented sample, and no AI model is connected. Grok integration is planned and has not been built.

## The problem

One wellness trip can involve a hotel, a driver, an interpreter and several venues. They often work in different languages and confirm things separately. Details get lost on the way: a date shifts, an estimate becomes a price, or "not confirmed yet" turns into "confirmed".

## What works today

- **Three full interfaces.** Switching between Chinese, English and Russian keeps every choice.
- **Trip planner.** Plans for 2, 3, 5 or 7 days by destination, interests and pace, with transfer and interpreter needs marked.
- **Coordinator brief.** The same facts in any of the three languages, to copy or download. It always states that no request has been sent.
- **Service directory.** Twelve sample listings in six categories. Unknown prices and availability are shown as not confirmed.
- **Question routing.** Keyword rules sort a question into seven topics. Anything medical goes to a qualified professional, and emergency wording shows the local ambulance number.
- **Fact check.** Compares a translation with the facts in the original message: date, time, amount and booking state.

| Planner | Fact check |
| --- | --- |
| ![Three-day plan with items to confirm and a brief in Chinese](docs/screenshots/planner-en.png) | ![Fact check showing that a translation wrongly claims a confirmed visit](docs/screenshots/fact-check-en.png) |

Russian and mobile views are in [docs/screenshots](docs/screenshots).

## Why a model like Grok

Rules can fill a schedule. They can't read a free-form message in Russian and pass it on in Chinese without changing its meaning. That is the job planned for Grok, along with answers grounded in verified service records and structured itineraries. See the [integration plan](docs/grok-integration.md).

The repository already contains the test for that job: [30 multilingual cases](evaluations/cases.json) covering dates, prices, booking states, sources, escalation, constraints and missing information. Each case has a faithful text and a deliberately wrong one, both written by hand, and the checker tells them apart in all 30. **No model has been run on these cases, so there are no accuracy figures yet.** The [methodology](evaluations/methodology.md) explains the limits.

## Run it

You need Node.js 22.12 or newer. No API key or account is required.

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
| `npm run test:browser` | Browser tests against the build. Uses Microsoft Edge; set `BROWSER_CHANNEL=chromium` to use Playwright's browser |

## How it fits together

```mermaid
flowchart LR
  UI["Interface in zh, en, ru"] --> API["AssistantProvider"]
  API --> Rules["LocalRuleProvider (today)"]
  API -.-> Grok["Server-side Grok provider (planned)"]
  Rules --> Plan["Itinerary as language-neutral IDs"]
  Plan --> UI
  Plan --> Brief["Coordinator brief in any language"]
```

Plans are stored as IDs and worded only when shown, so a language switch cannot change a fact. More in [docs/architecture.md](docs/architecture.md).

## Limits

- Question routing matches keywords. It misses unusual wording and sends some harmless questions to a professional on purpose.
- The fact check finds the errors each case describes. It does not judge fluency.
- Bookings, payments, accounts and live staff do not exist in this version.
- The Russian text has not been reviewed by a second native or professional reader.

## Responsible design

IsleDesk gives no diagnosis or treatment advice. Choices and questions stay in the browser, and only the language setting is saved. Details are in [docs/privacy.md](docs/privacy.md). The project is not affiliated with any hotel, clinic or tour operator.

## Author

Built by Waynendo, an AI product builder in Hainan: [@Waynendo1 on X](https://x.com/Waynendo1). Built with the help of AI coding tools.

Code is available under the [MIT License](LICENSE). The Onest font is licensed under the SIL Open Font License 1.1.
