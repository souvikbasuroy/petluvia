# PETLUVIA

PETLUVIA is a React and Vite pet adoption app with an Express API, Firebase Authentication, Firebase Storage, Firestore, and four CrewAI tasks backed by Gemini.

## Project layout

- `client/` — React 19 and Vite frontend. Deploy this folder to Vercel.
- `server/` — Express 5 API, Firebase Admin integration, pets/adoption and conversation routes. Deploy this folder as a container to Cloud Run or another persistent container host.
- `server/ai-agents/` — FastAPI worker used by the image analysis, description writing, proofreading, and translation tasks. The Express server starts it inside the backend container.

## Local setup

Install dependencies in both apps:

```powershell
cd client
npm ci
cd ..\server
npm ci
python -m venv ai-agents/.venv
ai-agents/.venv\Scripts\python.exe -m pip install -r ai-agents/requirements.txt
```

Copy `server/.env.example` to `server/.env`, then configure the Firebase bucket, local Firebase credentials, and Gemini key. Keep `.env` and service-account files out of Git. The client uses `http://localhost:3000/api` locally; override it in `client/.env.local` if needed.

Start the API from `server/` with `npm run dev`, then start the frontend from `client/` with `npm start` in another terminal.

## Public deployment: GitHub, Vercel, and Cloud Run

The Vercel project should use the GitHub repository with **Root Directory** set to `client`. `client/vercel.json` sets the build output and rewrites client-side routes to the SPA entry point, so refreshing a pet, chat, or settings URL loads the app correctly.

Deploy the Express API and CrewAI worker together from `server/Dockerfile` to Cloud Run. Vercel serves the frontend; it does not run this long-lived Python worker. Set these Vercel Production environment variables before building:

- `VITE_API_URL=https://YOUR-CLOUD-RUN-SERVICE-URL/api`

Set the backend environment on Cloud Run:

- `NODE_ENV=production`
- `PET_STORAGE_BACKEND=firestore`
- `FIREBASE_STORAGE_BUCKET=petluvia.firebasestorage.app`
- `CORS_ORIGIN=https://YOUR-PRODUCTION-VERCEL-DOMAIN` (add a comma-separated custom domain if used; use exact origins, no wildcard)
- `GEMINI_API_KEY` and, if needed, `GEMINI_MODEL`

Attach a Cloud Run runtime service account with Firestore data access and Firebase Storage object access. Use platform secrets for the Gemini key; do not upload `.env` or a service-account JSON file. Add the production Vercel domain under Firebase Authentication **Authorized domains** so Google and email sign-in can complete on the public site. Preview domains need to be added to the backend CORS allowlist if previews should call production APIs.

Pet listings and adoption requests use Firestore in production. Local development uses `server/data/pets.json`. The existing 17 local pet records are in the `pets` collection with their existing IDs. From `server/`, `npm run migrate:pets:firestore` can safely copy any missing local records without overwriting existing Firestore documents. Listing responses omit owner email addresses. Image files remain in Firebase Storage.

## Checks

From `client/`: `npm ci`, `npm run lint`, and `npm run build`.

From `server/`: `npm ci`, `npm test`, `npm run lint`, and `npm run build`.

GitHub Actions runs the client/server checks and a Python syntax check on pushes and pull requests. AI generation calls are excluded from CI because they need a live key and may incur usage charges.
