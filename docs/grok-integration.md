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

## Order of work

1. Run the 30 evaluation cases from a local script and publish raw outputs with the model name and date.
2. Read every output by hand, and record additions that the source does not support as a separate answer.
3. Add harder cases where the model fails.
4. Connect message reading behind a switch that is off by default.

Real patient or health records will not be sent to a model.
