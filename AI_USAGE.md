# AI usage log

- Gemini is listed as an optional provider for future grounded commentary, match Q&A and moderation.
- The current checked-in MVP does not yet call Gemini. Do not claim provider-backed AI is complete until the integration is implemented, configured with a secret and tested.
- Never put a real API key in source control. Use `GEMINI_API_KEY` in the deployment environment.
- Match facts should be calculated from persisted ball data. The model must not invent scores, player names or statistics; unsupported questions should receive a clear unavailable answer.
