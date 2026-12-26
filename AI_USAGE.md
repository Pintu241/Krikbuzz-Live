# AI usage log

## Gemini integration
Set GEMINI_API_KEY and optionally GEMINI_MODEL in the server environment.

- Ball commentary: generated asynchronously from only the current ball's batsman, bowler, runs, wicket and over/ball position. The score is persisted and broadcast first; commentary is saved and emitted later. If Gemini is not configured or fails, a deterministic fallback sentence is used.
- Chat moderation: when Gemini is configured, each chat message is classified for harassment, threats, hate and sexual abuse before it is saved. A small deterministic fallback filter blocks obvious profanity, links and script payloads when no key is configured.
- Ask the match: numeric facts are calculated from MongoDB ball records first. When Gemini is configured, it may rephrase the verified answer; numeric claims are checked against the deterministic answer and the top-scorer name is checked against the stored result. Unsupported questions are declined without an LLM guess.

## Safety and secrets
Never commit the API key. Store it in the deployment provider's secret/environment settings. Do not use AI output as the source of truth for scores or prediction scoring. For production, make moderation fail closed, add human review/reporting and evaluate false positives/negatives.
