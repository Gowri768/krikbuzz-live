# Krikbuzz Live

A real-time cricket match centre with AI: live scoreboard, ball-by-ball feed, predictions, leaderboard, fan chat and "Ask the match".

**Live app:** https://krikbuzz-live-8qkp.onrender.com
**Architecture:** see [ARCHITECTURE.md](ARCHITECTURE.md)

## Test logins
| Role | Email | Password |
|---|---|---|
| Fan | you@example.com | test1234 |
| Admin | admin@krikbuzz.test | Krik@2026admin |

## Tech stack
React (Vite), Node.js with Express, `ws` WebSockets, MongoDB Atlas, Groq (gpt-oss) for AI, Web Push. Hosted on Render. UptimeRobot keeps the free server awake.

## Run locally
1. Server: `cd server`, `npm install`, copy `.env.example` to `.env` and fill it, then `npm start`
2. Client: `cd client`, `npm install`, `npm run dev` (it connects to the live server)
3. Tests: `cd server`, `node --test` (needs internet, it also calls the live API)

## Environment variables (`.env.example`)
`MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `GROQ_API_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`

## Feature status
| Requirement | Status |
|---|---|
| M1 Auth and roles (fan, admin enforced on the server) | Done |
| M2 Live feed (sequence numbers, scoreboard, legal-ball overs, run rate) | Done |
| M3 Realtime (WebSocket fan-out, reconnect replay with `since`) | Done |
| M4 Predictions (one per fan per over, locked, scored, leaderboard) | Done |
| M5 Fan chat (realtime, 5 messages per 10 s, AI moderation returns 422) | Done |
| M6 AI (commentary per ball, "Ask the match" from stored data only) | Done |
| M7 Product quality (mobile UI, loading and error messages) | Done |
| G1 Scale WebSocket hub with Redis pub/sub | Not done |
| G2 AI innings summary with 3 highlights | Done |
| Bonus: offline PWA scorecard | Done |
| Bonus: voice "Ask the match" (Chrome or Edge, uses browser speech recognition) | Done |
| Bonus: push notifications for wickets (Chrome or Edge, at most one alert every 10 minutes) | Done |

## API contract
- `GET /api/health`
- `POST /api/auth/signup`, `POST /api/auth/login` (return `{ token, user }`, Bearer auth)
- `GET /api/matches`, `GET /api/matches/:id/balls?since=<seq>`
- WebSocket `/ws?matchId=<id>&since=<seq>`
- `POST /api/matches/:id/predictions`, `GET /api/matches/:id/leaderboard`
- `POST /api/matches/:id/chat`, `POST /api/matches/:id/ask`
- `POST /api/matches/:id/simulate` (admin only)
- `GET /api/matches/:id/summary`

## Demo match
Match id `demo` is always live. A simulator creates a ball every 2.5 seconds and loops forever. The ball data is simulated, not from a real match.

## How the AI is kept honest
- "Ask the match" gets only stats computed on the server from stored balls, and must say it can't answer when the data is not enough.
- Commentary uses only the data of each ball. It is batched and cached to stay inside the free AI limit, and falls back to plain text if the AI fails.
- Innings summary highlights are rejected if they contain a number that is not in the stats, and plain facts are shown instead.

## Known limits
- One server instance. More would need Redis pub/sub.
- Only the last 2,000 balls are replayed after a restart, and balls older than 7 days are deleted.
- The free AI plan has rate limits. When it is reached, commentary falls back to plain text.
- When the AI limit is reached, chat uses a basic word filter and Ask answers only simple questions from the stored stats.
- Voice input needs Chrome or Edge and an internet connection, because the browser sends the audio to its speech service.

## AI usage log
- 21 Dec: Used Claude to plan the project and write the server, client and deployment steps. I set up the repo, deployed, debugged and tested it.
- 22 Dec: Used Claude to fix Ask the match, commentary for replayed balls, AI rate limits, memory caps and error handling.
- 23 Dec: Used Claude to add contract tests, the offline PWA, the AI innings summary and AI-limit fallbacks.
- 24 Dec: Used Claude to add voice Ask the match and wicket push notifications, and to fix a deploy error (web-push import) and noisy alerts.
- In the app: Groq (gpt-oss) for chat moderation, commentary, Ask the match and summaries.