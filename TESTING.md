# Testing and verification

## Local checks
1. `npm install`
2. `npm run build`
3. `npm test`
4. `docker compose up --build`
5. Check `GET /api/health` returns `{ "status": "ok" }`.
6. Open two browser sessions and confirm both receive the same ball sequence.
7. Disconnect one session, note its last sequence, reconnect with `since=<seq>` and verify missed deliveries arrive in order.

## Current implementation status
The checked-in API currently provides health, match listing, score snapshot, ball replay and live demo simulation. Authentication, prediction scoring, fan chat, AI Q&A/moderation, complete admin controls and Redis multi-instance fan-out remain to be implemented and tested. Do not mark these mandatory requirements complete yet.

## Performance test
Do not claim the 1-second/50-client requirement is met until a repeatable load test has been run against the deployed URL and its results are recorded here. For 100k users, add multi-instance sockets, Redis Pub/Sub, caching, queue-based AI work and backpressure before load testing.
