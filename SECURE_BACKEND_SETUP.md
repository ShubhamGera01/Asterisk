# AsteRisk secure AI backend

## Architecture
- Frontend remains the Vite/React application.
- Gemini calls run on the Express server in `server.ts`.
- AI endpoints require a Firebase Authentication ID token verified by Firebase Admin.
- The Gemini key and Firebase service-account JSON are server-only Render environment variables.
- Contract PDFs are held in server memory for the request and are not written to disk or Firestore.

## Firebase setup
1. Open Firebase Console → Authentication → Sign-in method.
2. Enable Google and save.
3. In Authentication → Settings → Authorized domains, add your GitHub Pages hostname (for example `shubhamgera01.github.io`) and your local development hostname `localhost`.
4. In Project settings → Service accounts, generate a private key for the Firebase Admin SDK. Keep the downloaded JSON private; do not commit it.
5. In Render, set `FIREBASE_SERVICE_ACCOUNT_JSON` to the entire service-account JSON on one line. Never put this value in a Vite variable or frontend file.

## Render Web Service
- Connect this repository and select branch `secure-gemini-backend`.
- Runtime: Node.
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Set `NODE_ENV=production`.
- Set `GEMINI_API_KEY` to the shared Google AI Studio key.
- Set `FIREBASE_SERVICE_ACCOUNT_JSON` to the private service-account JSON.
- Set `FRONTEND_ORIGIN` to the exact origin of the deployed frontend (origin only, no path), e.g. `https://shubhamgera01.github.io`.
- Optional: `GEMINI_CONTRACT_MODEL=gemini-2.5-flash`, `GEMINI_CHAT_MODEL=gemini-helium`.
- After deploy, test `https://YOUR-SERVICE.onrender.com/api/health`. It should report `status: ok`, `aiConfigured: true`, and `authConfigured: true`.

## Frontend build
The frontend must know the Render service URL at build time. Set `VITE_API_BASE_URL=https://YOUR-SERVICE.onrender.com` in the frontend build environment and rebuild/redeploy the static frontend. For local development, use `VITE_API_BASE_URL=http://localhost:3000`.

## Local development
Copy `.env.example` to `.env`, fill the server-only values, then run:
```bash
bun install
bun run dev
```
Never commit `.env`, service-account JSON, or API keys.

## Security notes
- Per-user in-memory limit is 10 AI calls per minute per running instance. It resets on restart and is not shared across multiple Render instances; add a shared rate-limit store before scaling.
- The 50 MB PDF limit is enforced on the server, with a PDF header check.
- The service-account JSON is a privileged secret. Restrict access to the Render service and rotate it if exposed.
- Health endpoint reports only whether secrets are configured, not their values.
- Do not deploy until Firebase Google sign-in is enabled and the two server secrets are configured.
