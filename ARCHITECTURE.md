# Krikbuzz Live — Architecture

## Overview
Krikbuzz Live uses a modular-monolith architecture: one React client, one Node/Express API process, a realtime hub, a demo ball simulator, MongoDB persistence and optional Gemini AI tasks. Modules are kept separate in code without the operational overhead of microservices.

```mermaid
flowchart TD
  FAN[Fan browser] -->|REST| API[Express API]
  FAN <-->|Socket.IO / WebSocket| HUB[Realtime hub]
  API --> DB[(MongoDB)]
  SIM[Ball simulator] --> DB
  SIM --> HUB
  HUB --> FAN
  SIM --> AI[Async AI commentary]
  AI --> GEM[Gemini API]
  API --> QA[Grounded match Q&A]
  QA --> DB
```

## Ball journey
1. The simulator generates a delivery for match `demo`.
2. The backend assigns a monotonically increasing match sequence number.
3. It stores the delivery and updates score state.
4. The hub broadcasts the ball event to connected fans.
5. AI commentary is generated separately; a slow AI response never blocks score updates.

## Reconnect
The browser remembers the last applied `seq`. On reconnect it sends `matchId` and `since`. The server fetches all stored deliveries with `seq > since`, sorts them ascending and replays them. The browser de-duplicates by sequence. A production-grade replay/live handoff should use a per-match queue or Redis Streams to close the race between replay and live subscription.

## Data model
- User: name, normalized email, password hash, fan/admin role.
- Match: teams, innings, runs, wickets, legal balls, next sequence.
- Ball: match id, sequence, innings, over, ball, runs, extras, wicket, legal flag, commentary.
- Prediction: user, match, innings, over, bucket, points; unique index prevents duplicate predictions.
- ChatMessage: match, user, text and timestamp.

## Scaling to 100,000 fans
A single socket process is not enough. Run multiple API/socket instances behind a load balancer, use Redis Pub/Sub for cross-instance fan-out, retain MongoDB as durable history, cache score snapshots, queue AI tasks, add connection limits/backpressure, and measure p95/p99 latency with a realistic load test. Redis Pub/Sub is transport, not the durable event store.

## Trade-offs
Socket.IO gives rooms and convenient reconnect handling. MongoDB fits the delivery document feed. AI is optional so provider failures cannot pause the match. The simulator is illustrative demo data, not an official cricket feed. Real multi-instance fan-out and high-concurrency claims require deployment and load-test evidence.
