# Testing and verification

## Local checks
1. npm install
2. npm run build
3. npm test
4. Copy .env.example to .env and configure MongoDB/JWT.
5. docker compose up --build
6. Check GET /api/health returns { "status": "ok" }.
7. Open two browser sessions and verify each receives the same increasing ball sequence.
8. Disconnect one session, note its last sequence, reconnect with since=<seq> and verify missed balls arrive in order.
9. Test signup/login, fan/admin authorization, duplicate predictions, prediction locking, scoring, the 6th chat message within 10 seconds and abusive message rejection.

## Automated tests
The current unit tests cover prediction bucket boundaries and the 10/3/0 scoring rule. GitHub Actions runs npm install, npm run build and npm test on pushes and pull requests.

## Performance
The 50-client delivery-within-1-second requirement has not been load-tested yet. Do not claim it passes until a repeatable test is run against the deployed URL and results are recorded. 100k fan readiness requires multi-instance sockets, Redis, caching, backpressure and queue-based AI work.
