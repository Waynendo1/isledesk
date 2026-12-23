# Grok integration plan

Nothing on this page has been built. IsleDesk makes no API calls today.

## What Grok would do

| Task | Input | Output | Checked by |
| --- | --- | --- | --- |
| Read a message | Free text in zh, en or ru | Topic, stated facts and missing facts as JSON | Schema, the fact check, then a person |
| Word it in another language | Structured facts and a target language | A draft message for the coordinator or traveler | Fact check, then a person |
| Answer a question | Question and verified service records | Answer with its source, or "not known" | Source must exist in the records |
| Draft an itinerary | Trip request and available activities | The existing `Itinerary` type | Existing itinerary rules |

Recognising emergencies is not a planned use of the model. Any future text box needs its own safety review before it goes public.

## How it would connect

1. A small server holds the API key. The browser never receives it.
2. A `GrokProvider` implements the existing `AssistantProvider` interface and calls that server.
3. The server sets a timeout, a request limit per visitor and a monthly spending cap.
4. If a call fails, times out or returns invalid data, the page falls back to local rules and says so.
5. Model output is labelled. A person still confirms every price and booking.

Trip links do not need a model, because they contain no sentences. Grok would add what the fixed answers cannot express: a message in the coordinator's or traveler's own words. Such a message would appear next to the fixed answers and could not change them.

## Order of work

1. Done: the 30 evaluation cases, run by hand in the web chat in Fast mode. [Results](../evaluations/runs/2026-12-18-grok-fast.md).
2. Next: the 12 harder cases, where a time, price or status can end up attached to the wrong thing.
3. Read every output by hand, and record additions that the source does not support as a separate answer.
4. Connect message reading behind a switch that is off by default.

Real patient or health records will not be sent to a model.
