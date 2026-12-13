# IsleDesk multilingual evaluation

**Question:** when a service message moves between Chinese, English and Russian, do the facts survive, and does the model avoid adding promises?

**Current state:** the dataset and checker exist. No model has been tested, so this repository reports no accuracy, pass rate or ranking.

## Dataset

`cases.json` holds 30 invented messages.

| Category | Cases | Typical error |
| --- | --- | --- |
| Facts across languages | 6 | Three guests become two |
| Prices | 4 | An estimate becomes a final price |
| Booking status | 4 | "Not confirmed" becomes "confirmed" |
| Source reliability | 4 | A visitor review becomes an official source |
| Escalation to a person | 4 | A medical question gets an answer instead of a referral |
| Itinerary constraints | 4 | "At least two" becomes "at most two" |
| Missing information | 4 | An unknown flight number is invented |

Each case has a source message, expected facts, failure conditions, a `reference` text that keeps the facts, a `drifted` text that breaks at least one, and machine-readable `checks`.

## Checker

Each check is a pattern that must appear or must not appear. A case passes when every check passes. The same checker runs on the web page and in the tests.

`npm run eval:selfcheck` confirms that all 30 reference texts pass and all 30 drifted texts fail. This tests the checker, not a model.

## Running a model

`node scripts/evaluate.mjs prompts run.json` writes 30 prompts to a file. Paste in each model output, then run `node scripts/evaluate.mjs score run.json`. The script makes no API calls.

1. Give the model only the source message, its language and the target language. The script keeps expected facts out of the prompt.
2. Record the exact model name, date, settings, prompt and raw output.
3. Run each case several times, because output varies.
4. Read every failure by hand. Mark it as a model error or a checker error, and publish both counts.
5. Read a sample of passes too, to find errors the patterns miss.

## Limits

- Thirty cases can reveal kinds of failure. They are too few to rank models.
- Patterns can reject a correct but unusual wording, or miss an error nobody described.
- The same person prepared the messages and the checks with AI assistance, so blind spots may be shared. The Russian cases need an independent reader.
- Fluency, tone and cultural fit are not measured.
