# Krikbuzz Live 🏏

A real-time cricket match centre with a live demo scoreboard, ball-by-ball feed, predictions, fan chat and match Q&A.

## Stack
React + Vite + TypeScript · Node.js + Express · MongoDB · Socket.IO · JWT · Gemini (optional) · Docker Compose.

## Local setup
1. Install Node.js 20+ and MongoDB 7+.
2. Copy `.env.example` to `.env` and set a strong JWT secret.
3. Run `npm install`.
4. Run `npm run dev:server` and `npm run dev:client` in separate terminals.
5. Open http://localhost:5173.

## Docker
Run `docker compose up --build` and open http://localhost:8080.

## Required endpoints
`GET /api/health`; `POST /api/auth/signup`; `POST /api/auth/login`; `GET /api/matches`; `GET /api/matches/:id/balls?since=<seq>`; `POST /api/matches/:id/predictions`; `GET /api/matches/:id/leaderboard`; `POST /api/matches/:id/chat`; `POST /api/matches/:id/ask`; admin-only `POST /api/matches/:id/simulate`. Raw WebSocket compatibility: `/ws?matchId=demo&since=0`.

See ARCHITECTURE.md and INTERVIEW_GUIDE.md. Never commit `.env`, credentials or API keys.
