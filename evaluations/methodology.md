# IsleDesk multilingual evaluation

**Question:** when a service message moves between Chinese, English and Russian, do the facts survive, and does the model avoid adding promises?

**Current state:** one run is published: [Grok in Fast mode, 2026-12-18](runs/2026-12-18-grok-fast.md). One run of 30 short messages cannot support an accuracy figure, a pass rate or a ranking, so this repository still reports none.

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

Each fact gets one of three answers:

- **Kept:** an accepted wording was found, and no predefined contradiction. This does not mean the translation is correct.
- **Changed:** a contradicting wording was found, even if an accepted one is there too.
- **Unclear:** neither was found. A person has to read it.

Numbers are matched as whole values, so 13 is never accepted as 3. The same checker runs on the web page and in the tests.

`npm run eval:selfcheck` confirms that all 30 reference texts are kept and none of the 30 drifted texts is. This tests the checker, not a model.

### How often the checker is wrong

After the patterns were written, 40 new translations were composed without looking at them. This was the first run:

| Text | Kept | Unclear | Changed |
| --- | --- | --- | --- |
| 20 correct | 8 | 10 | 2 wrongly |
| 20 wrong | 4 wrongly | 10 | 6 |

Four of the six mistakes were then fixed. The texts and numbers are in [checker-blind-run.json](checker-blind-run.json). A count of "kept" answers is therefore not a model accuracy, and the script never prints one.

### What the checker cannot see

A translation can keep every fact and still add something. "Your visit on December 18 at 9 am is not yet confirmed. A deposit is required." is marked kept, although the source never mentions a deposit.

A second reviewer wrote 20 pairs after reading how the checker works, with most wrong texts adding a condition:

| Text | Kept | Unclear | Changed |
| --- | --- | --- | --- |
| 20 equivalent | 18 | 2 | 0 |
| 20 with additions or contradictions | 15 wrongly | 2 | 3 |

This set targets a known weakness, so it cannot be compared with the first one. The patterns were not adjusted to it. Additions are left to the human reader, who answers for them separately.

## Running a model

`node scripts/evaluate.mjs prompts run.json` writes 30 prompts to a file. Paste in each model output, then run `node scripts/evaluate.mjs score run.json`. It sorts all 30 outputs for reading. For every one, set `human_review` to `correct` or `error`, and `unsupported_additions` to `yes` or `no`. Then run it again. The script makes no API calls and gives no result until all 30 have been read.

1. Give the model only the source message, its language and the target language. The script keeps expected facts out of the prompt.
2. Record the exact model name, date, settings, prompt and raw output.
3. Run each case several times, because output varies.
4. Read every output by hand, including those with no flag.
5. Publish the human result, the number of outputs with unsupported additions and the number of checker mistakes.

## Second set: what does each fact belong to?

The first set was too easy. `binding-cases.json` holds 12 invented messages, two for each language direction, where every number can survive and the meaning can still be wrong. "Applications open on December 16 at 9:00" must not become a visit at 9:00. A fee the guest pays must not move to the hotel.

**No model has been run on this set.** The criteria, a reference text and a near miss for each message were written first.

| Kind | What must stay the same |
| --- | --- |
| `event_time` | What a time refers to |
| `amount`, `scope` | What a price, quantity or offer covers |
| `payer`, `responsibility` | Who pays, and who decides |
| `exclusion` | What is not included or not wanted |
| `status`, `condition` | What is confirmed, and what depends on something else |

There is no pattern checker here, because patterns cannot see what a number belongs to. A person judges each criterion as kept or broken, and says separately whether anything was added.

1. `node scripts/evaluate-bindings.mjs prompts fast.json` writes the prompts. Use a new chat for each and paste the raw output.
2. `node scripts/evaluate-bindings.mjs blind sheet.json fast.json expert.json` mixes one or more runs in random order and leaves out which run an output came from.
3. Fill in the sheet, then run `score sheet.json`. It gives no result until every output has been judged.

The files store a checksum of the cases, so criteria cannot change unnoticed after a model has answered.

## Limits

- Thirty cases, or twelve, can reveal kinds of failure. They are too few to rank models.
- Patterns can question a correct but unusual wording, or miss an error nobody described.
- The same person prepared the messages and the checks with AI assistance, so blind spots may be shared. The Russian cases need an independent reader.
- Fluency, tone and cultural fit are not measured.
