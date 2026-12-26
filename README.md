# Krikbuzz Live 🏏

A mobile-first cricket match centre with a continuously running demo scoreboard and live ball feed. Built with React, Node.js, Express, MongoDB and Socket.IO.

## Current status
This is an in-progress MVP foundation. The current API implements health, match listing, score snapshot, persisted ball replay and a continuously running demo simulator. The React UI displays the score and recent deliveries. Authentication, predictions, chat, grounded AI, complete admin authorization and Redis scaling are not yet implemented. See TESTING.md for the exact status. Do not submit this as fully meeting the brief until all mandatory items are completed and tested.

## Stack
React + Vite · Node.js + Express · MongoDB + Mongoose · Socket.IO · Docker Compose. Gemini is planned but not yet wired into this MVP.

## Local setup
1. Install Node.js 20+ and MongoDB 7+.
2. Copy `.env.example` to `.env`.
3. Run `npm install`.
4. Run `npm run dev:server` and `npm run dev:client` in separate terminals.
5. Open http://localhost:5173.

## Docker
Run `docker compose up --build` and open http://localhost:8080.

## Implemented endpoints
- `GET /api/health`
- `GET /api/matches`
- `GET /api/matches/:id/score`
- `GET /api/matches/:id/balls?since=<seq>`
- Socket.IO room `match:demo`
- Raw WebSocket `/ws?matchId=demo&since=0`

See ARCHITECTURE.md, INTERVIEW_GUIDE.md, AI_USAGE.md and TESTING.md. Never commit `.env`, credentials or API keys.
