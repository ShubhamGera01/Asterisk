# AsteRisk

AsteRisk is a contract intelligence workspace with a server-side Gemini integration.

## Security architecture

- Clerk handles user sign-in and issues session tokens.
- Express verifies Clerk sessions before allowing AI API requests.
- Gemini requests run only on the server. The Gemini API key is stored in the server-only `GEMINI_API_KEY` environment variable.
- A verified Clerk email is bridged to a Firebase custom token so the existing Firestore workspace and owner-scoped security rules continue to work.
- Contract PDFs are sent to the authenticated backend endpoint `POST /api/analyze-contract` as multipart form data with field name `file`.
- The assistant endpoint is `POST /api/assistant/chat`.
- `GET /api/health` reports service readiness without exposing secret values.

## Local setup

1. Install dependencies with `npm install` (or `bun install`).
2. Copy `.env.example` to `.env`.
3. Set the required values listed below.
4. Run `npm run dev`.

## Required environment variables

### Frontend build variable

- `VITE_CLERK_PUBLISHABLE_KEY`: Clerk publishable key. This is designed to be public and is embedded in the frontend build.

### Server-only variables

- `CLERK_SECRET_KEY`: Clerk secret key. Never prefix it with `VITE_`.
- `GEMINI_API_KEY`: the single shared Gemini API key. Never expose it to the browser.
- `FIREBASE_SERVICE_ACCOUNT_JSON`: Firebase Admin service-account JSON, stored as a Render secret environment variable.

Optional:
- `FRONTEND_ORIGIN`: comma-separated exact allowed browser origins when the frontend and API are hosted on different origins. Leave unset for same-origin hosting.
- `GEMINI_CONTRACT_MODEL`: defaults to `gemini-2.5-flash`.
- `GEMINI_CHAT_MODEL`: defaults to `gemini-helium`.
- `VITE_API_BASE_URL`: defaults to same-origin requests. Set only when the API is hosted separately.

## Render deployment

Deploy this branch as a Node web service:

- Build command: `npm install && npm run build`
- Start command: `npm run start`
- Health check path: `/api/health`
- Runtime: Node
- Recommended region for India-based users: Singapore

Configure the frontend build variable `VITE_CLERK_PUBLISHABLE_KEY` and server-only `CLERK_SECRET_KEY`, `GEMINI_API_KEY`, and `FIREBASE_SERVICE_ACCOUNT_JSON` in the Render service Environment page. Trigger a deploy after saving the variables. Never commit `.env` or any service-account JSON file.

## Notes

- The Firebase Admin service account is needed only for issuing Firebase custom tokens to preserve the existing Firestore security model.
- Users must have a verified primary email in Clerk before the backend issues a Firebase workspace token.
- API requests are authenticated per user and limited to 10 AI requests per minute per server instance. For multi-instance production scaling, replace the in-memory limiter with a shared store.
