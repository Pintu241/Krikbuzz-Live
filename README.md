# Krikbuzz Live 🏏

A mobile-first, real-time cricket match centre built with React, Vite, Node.js, Express, MongoDB, Socket.IO, and Gemini AI. Fans can follow live ball-by-ball deliveries, ask the Matchdesk AI about live scorecard & player stats, predict the next over, climb the leaderboard, and chat in real time.

## Features
- **Live Broadcast Scoreboard:** Team crests, live score, wickets, overs, current run rate, active batter/bowler, last 6 deliveries, and a sticky mobile match bar on smaller screens.
- **Ball-by-Ball Commentary Timeline:** Sequenced deliveries with distinct visual indicators for dot balls (`•`), runs (`1–3`), fours (`4`), sixes (`6`), wickets (`W`), and extras, plus Gemini-generated broadcast commentary (with deterministic fallback).
- **Matchdesk (AI Q&A):** Grounded answers computed directly from stored match and ball data—including score, run rate, wickets, boundaries, top scorer, individual batter/bowler stats, and last-over summaries.
- **Next-Over Predictions & Leaderboard:** One prediction per user per over (`0–5`, `6–10`, `11+` runs), locked when the over starts and scored `10 / 3 / 0` pts after the over, with a Top-3 podium leaderboard.
- **Live Fan Stand Chat:** Authenticated chat with modern message bubbles, 5 messages per 10 seconds rate limiting, and Gemini moderation + fallback filtering.
- **Authentication & Roles:** JWT signup/login with `fan` and `admin` roles (`ADMIN_EMAIL` + `ADMIN_SIGNUP_TOKEN` for admin signup).
- **Real-Time Replay:** Socket.IO fan-out and raw `/ws` WebSocket endpoint supporting `since=<seq>` replay on reconnect.

## Tech Stack
- **Frontend:** React 18, Vite, CSS3 (`client/`)
- **Backend:** Node.js 20+, Express, TypeScript, Socket.IO, `ws` (`server/`)
- **Database:** MongoDB + Mongoose
- **AI:** Google Gemini API (`@google/generative-ai`, optional)
- **Deployment:** Vercel (frontend) + Render / Docker Compose (backend)

## Run Locally
1. Install **Node.js 20+** and **MongoDB 7+** (or use a MongoDB Atlas URI / Docker).
2. Copy `.env.example` to `.env` and set `MONGODB_URI` and a unique `JWT_SECRET`. Add `GEMINI_API_KEY` for Gemini commentary and chat moderation.
3. Install dependencies from the repository root:
   ```bash
   npm install
   ```
4. Start the backend and frontend in separate terminals:
   ```bash
   npm run dev:server
   npm run dev:client
   ```
5. Open `http://localhost:5173`.

## Cloud Deployment (Vercel + Render)
1. **Backend on Render:**
   - Connect the repository with **Dockerfile Path** `server/Dockerfile` and **Docker Build Context Directory** `.` (repo root).
   - Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN` (your Vercel URL), and `GEMINI_API_KEY`.
2. **Frontend on Vercel:**
   - Set **Root Directory** to `client` and **Framework Preset** to `Vite`.
   - Set `VITE_API_URL` to your deployed Render backend URL and redeploy.

## Docker
Create `.env` first, then run:
```bash
docker compose up --build
```
Open `http://localhost:8080`. Nginx serves the client and proxies `/api` and Socket.IO/WebSocket traffic to the API container.

## Scripts
- `npm run dev:server` — Start Express + Socket.IO server with `tsx watch`
- `npm run dev:client` — Start Vite dev server
- `npm run build` — Type-check server (`tsc`) and build client (`vite build`)
- `npm test` — Run server unit tests (`vitest run`)

## API Contract
- `GET /api/health`
- `POST /api/auth/signup` and `POST /api/auth/login`
- `GET /api/matches` and `GET /api/matches/:id/score`
- `GET /api/matches/:id/balls?since=<seq>`
- `/ws?matchId=<id>&since=<seq>` raw WebSocket (Socket.IO is also enabled)
- `POST /api/matches/:id/predictions` and `GET /api/matches/:id/leaderboard`
- `GET /api/matches/:id/chat` and `POST /api/matches/:id/chat`
- `POST /api/matches/:id/ask`
- `POST /api/matches/:id/simulate` (admin only)

## Important Notes
The simulator generates demo match data, not an official cricket feed. See `ARCHITECTURE.md`, `AI_USAGE.md`, and `TESTING.md` for architecture and verification details. Never commit `.env` or API keys.
