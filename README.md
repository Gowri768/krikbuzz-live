# Krikbuzz Live
Live cricket match centre with AI.
Live link: https://krikbuzz-live-8qkp.onrender.com

## Setup
1. Server: `cd server`, `npm install`, `npm start`
2. Client: `cd client`, `npm install`, `npm run dev`
3. Copy `.env.example` to `.env` in `server` and fill the values.

## .env.example
MONGODB_URI=
JWT_SECRET=
ADMIN_EMAIL=
GROQ_API_KEY=

## Test logins
Fan: you@example.com / test1234
Admin: ADMIN-EMAIL / TEST-PASSWORD

## Feature status
Done: auth and roles, live feed with sequence numbers, WebSocket fan-out, reconnect replay, predictions and leaderboard, fan chat with rate limit and AI moderation, AI commentary, Ask the match, admin simulate, tests
Not done: Redis scaling, innings summary, bonus features

## AI usage log
- 21 Dec: Claude wrote most of the server and client code (simulator, WebSocket, auth, predictions, chat, AI features) and guided deployment. I set up the project, debugged, tested and deployed it.
- 22 Dec: Fixed Ask the match, commentary for replayed balls and AI rate limits with Claude's help.
- In the app: Groq (gpt-oss) is used for chat moderation, commentary and Ask the match.