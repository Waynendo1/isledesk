# Development

Node.js 22.12 or newer. No environment variables are needed.

```sh
npm ci
npm run dev            # local server with reload
npm test               # unit tests and evaluation self-check
npm run build          # type check, then build to dist/
npm run test:browser   # needs a build; serves it under /isledesk/
npm run screenshots    # needs a build; refreshes docs/screenshots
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
- **Evaluation case:** add it to `evaluations/cases.json` and update the expected counts in `tests/evaluation.test.ts`.
- **Destination:** add it to `REGIONS`, the locales and `MARKERS` in `src/components/IslandMap.tsx`.

## Deployment

`.github/workflows/deploy.yml` tests every push to `main` and deploys it to GitHub Pages. In the repository settings, set Pages > Source to "GitHub Actions" once.

## Rules

- Never put an API key in a `VITE_` variable or in `src/`. Both end up in the public page.
- Describe a feature as working only when a test or a person has confirmed it.
- Use invented data. Keep customer, company and health data out of the repository.
