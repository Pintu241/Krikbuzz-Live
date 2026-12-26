# Krikbuzz Live 🏏

A mobile-first cricket match centre built with React, Node.js, Express, MongoDB and Socket.IO. The demo match keeps running and fans can follow deliveries, predict the next over, chat and ask questions about stored match data.

## Features implemented
- JWT signup/login with fan/admin roles; the admin role is assigned to the configured ADMIN_EMAIL during signup.
- Persistent demo match and sequenced ball-by-ball feed; score, wickets, legal overs and run rate.
- Socket.IO live fan-out and raw WebSocket endpoint with replay from the supplied sequence number.
- Next-over predictions, one per user per over, scored 10/3/0 after the over; live leaderboard.
- Authenticated fan chat, 5 messages per 10 seconds, Gemini moderation when configured plus a basic fallback filter.
- Asynchronous one-line ball commentary; Gemini when configured, otherwise a deterministic fallback line.
- Match Q&A calculated from stored ball data; unsupported questions receive a limited-scope answer.
- Responsive React UI, Docker/Nginx deployment configuration, CI workflow and scoring unit tests.

## Stack
React + Vite · Node.js + Express · MongoDB + Mongoose · Socket.IO + ws · JWT + bcrypt · Gemini (optional) · Docker Compose + Nginx.

## Run locally
1. Install Node.js 20+ and MongoDB 7+.
2. Copy .env.example to .env and set a unique JWT_SECRET. Add GEMINI_API_KEY for Gemini commentary/moderation.
3. Run npm install from the repository root.
4. Run npm run dev:server and npm run dev:client in separate terminals.
5. Open http://localhost:5173.

## Admin account
Set ADMIN_EMAIL and a private ADMIN_SIGNUP_TOKEN in the server environment. Sign up with that email and enter the token in the optional invite field. The backend assigns the admin role server-side only when both match. Keep both values private.

## Docker
Create the local .env file first, then run docker compose up --build. Open http://localhost:8080. Nginx proxies API and Socket.IO/WebSocket traffic to the API container.

## API contract
- GET /api/health
- POST /api/auth/signup and POST /api/auth/login
- GET /api/matches and GET /api/matches/:id/balls?since=<seq>
- /ws?matchId=<id>&since=<seq> raw WebSocket; Socket.IO is also available.
- POST /api/matches/:id/predictions and GET /api/matches/:id/leaderboard
- POST /api/matches/:id/chat and POST /api/matches/:id/ask
- POST /api/matches/:id/simulate (admin only).

## Important limitations before production
The simulator is demo data, not an official cricket feed. Redis multi-instance fan-out, a durable distributed rate limiter, innings-summary generation, push notifications and a measured 50-client/100k-client load test are not included. Check GitHub Actions after pushes; do not claim the 1-second performance target without a real deployed load test.

See ARCHITECTURE.md, INTERVIEW_GUIDE.md, AI_USAGE.md and TESTING.md. Never commit .env or API keys.
