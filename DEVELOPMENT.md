# Development

Node.js 22.18 or newer. No environment variables are needed.

```sh
npm ci
npm run dev            # local server with reload
npm test               # unit tests and evaluation self-check
npm run build          # type check, then build to dist/
npm run test:browser   # needs a build; serves it under /isledesk/

npm run dev:internal   # adds a text box for trying the keyword rules
npm run test:internal  # builds dist-internal/ and tests that text box
npm run screenshots    # needs a build; refreshes docs/screenshots

node scripts/evaluate.mjs prompts run.json   # prompts to paste into a model
node scripts/evaluate.mjs score run.json     # sorts outputs for human review
```

Browser tests use Microsoft Edge by default. On a machine without Edge:

```sh
npx playwright install chromium
BROWSER_CHANNEL=chromium npm run test:browser
```

In PowerShell, set the variable first with `$env:BROWSER_CHANNEL = 'chromium'`.

## Common changes

- **Text:** edit all three files in `src/locales`. Tests fail on missing keys, mismatched placeholders and text left in the wrong language.
- **Activity:** add it to `ACTIVITIES` in `src/utils/itinerary.ts` and to `activities` in each locale.
- **Listing:** add it to `src/data/services.ts`. Tests currently require every listing to be a labelled sample. Change that rule only together with a way to record who checked a real listing and when.
- **Evaluation case:** add it to `evaluations/cases.json` and update the expected counts in `tests/evaluation.test.ts`. Write numbers as `<3>` or `<9:30>` and other values as `<!3>` or `<!9:30>`; the syntax is described in `src/utils/factCheck.ts`. Add `conflicts` for wordings that contradict the fact.
- **Keyword rules:** edit `src/utils/triage.ts`. Use `ruWord` when a Russian ending changes the meaning, as in поезд and поездка. Do not tune the rules to `evaluations/emergency-misses.json`: it documents what they miss.
- **Destination:** add it to `REGIONS`, the locales and `MARKERS` in `src/components/IslandMap.tsx`.

## Deployment

`.github/workflows/deploy.yml` tests every push to `main` and deploys it to GitHub Pages. Both browser suites run, but only `dist/` is published. In the repository settings, set Pages > Source to "GitHub Actions" once.

## Rules

- Never put an API key in a `VITE_` variable or in `src/`. Both end up in the public page.
- Describe a feature as working only when a test or a person has confirmed it.
- Never present a keyword match as a safety check, and never deploy `dist-internal/`.
- Never call a translation verified because the checker found nothing.
- Test rules with wording written after them. Tests written alongside the rules passed while a blind list failed almost completely.
- Use invented data. Keep customer, company and health data out of the repository.
