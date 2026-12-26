# Krikbuzz Live — Architecture

## Overview
A modular monolith keeps the demo simple to deploy: React/Vite browser client, Express API, Socket.IO + raw WebSocket hub, MongoDB persistence and an optional Gemini integration.

## Ball event flow
1. Simulator generates a delivery and assigns the next match sequence.
2. Ball is stored in MongoDB and match score state is updated.
3. The event is published to all connected match subscribers.
4. Commentary generation happens asynchronously and cannot block the score event.
5. At the end of each six-legal-ball over, predictions are scored: exact bucket 10 points, adjacent bucket 3, distant bucket 0.

## Reconnect and ordering
The browser stores its last applied sequence and sends it as since. The hub subscribes the client, buffers events arriving during replay, reads persisted balls with seq greater than since in ascending order, then flushes buffered events above the last replayed sequence. Clients de-duplicate by sequence. MongoDB is the replay source of truth.

## Data model
- User: display name, normalized unique email, bcrypt password hash, fan/admin role.
- Match: teams, innings, runs, wickets, legal ball count, next sequence, current-over runs.
- Ball: match id, sequence, innings, over, ball, runs, extras, wicket, legal flag, batsman, bowler and commentary.
- Prediction: match, user, innings, over, bucket, score and scored flag; compound unique index prevents a second pick.
- ChatMessage: match, user, display name, text and timestamp.

## Scaling discussion
A single Socket.IO process is not sufficient for 100,000 concurrent fans. Run multiple API/socket instances behind a load balancer, add the Socket.IO Redis adapter for cross-instance fan-out, use a durable event log/Redis Streams for replay, shared rate-limit storage, cached score snapshots, queue AI calls, and add backpressure and p95/p99 monitoring. Redis Pub/Sub is transport, not durable history.

## Trade-offs and boundaries
Socket.IO supplies rooms and browser reconnection; a raw ws endpoint is included for the required contract. MongoDB stores the match event history. AI is deliberately outside the critical scoring path. The demo simulator is not an official data provider. The 50-client/1-second target and 100k-fan architecture need deployment and load-test evidence.
