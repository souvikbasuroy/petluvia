# 🐾 PETLUVIA

### Every little life deserves a big love.

PETLUVIA is a full-stack pet adoption and rehoming platform that helps pet owners, adopters, rescuers, volunteers, and shelters connect. Users can publish pet listings, explore pets and their locations, message owners privately, and get help preparing listings with AI.

**Project type:** Full-stack web application  
**Frontend:** React, TypeScript, Vite  
**Backend:** Express 5, TypeScript, Firebase Admin SDK  
**Data and authentication:** Firebase Authentication, Cloud Firestore, Firebase Cloud Storage  
**AI:** Four CrewAI tasks powered by Gemini  
**Deployment:** Vercel, Google Cloud Run, Google Cloud Build, Docker

---

## Architecture and workflow

<!--
Save your architecture workflow image as:
docs/images/petluvia-architecture-workflow.png
-->

![PETLUVIA architecture and workflow](docs/images/petluvia-architecture-workflow.png)

The diagram shows the source and deployment flow separately from the live website and data flow.

---

## Features

- Firebase Authentication with email/password and Google sign-in.
- Pet listings with photos, animal information, health details, and location.
- Pet search, listing details, and a map view.
- Pet listing management with ownership and admin access checks.
- Private user-to-user messaging with read receipts and image/video attachments.
- Conversations are created when the first message is sent, so opening a draft chat does not create an empty inbox entry.
- Four AI-assisted listing tasks:
  - **Image Agent:** suggests visible pet details from an uploaded photo.
  - **Writer Agent:** drafts or improves a pet description.
  - **Proofreader Agent:** checks grammar and spelling.
  - **Translator Agent:** translates a description.
- AI suggestions can be reviewed and edited before use.

AI features depend on the backend worker and Gemini credentials being configured. Manual listing entry remains available.

---

## How the services connect

### Source code and deployments

1. GitHub stores the project source code.
2. A push to the configured branch can trigger:
   - **Vercel** to build and host the frontend from `client/`.
   - **Google Cloud Build** to build the backend Docker image from `server/` and deploy it to **Google Cloud Run**.
3. Vercel Dashboard manages the frontend deployment and environment configuration.
4. Google Cloud Console manages Cloud Run, Cloud Build, IAM, Secret Manager, and backend configuration.
5. Firebase Console manages the Firebase project and its Authentication, Firestore, and Storage services.

The consoles are management tools. Users interact with the website, not with the consoles.

### Live website and data flow

1. A user opens the React website hosted on Vercel.
2. Firebase Authentication signs in the user and issues a Firebase ID token.
3. The frontend sends API requests and the ID token to the Express API on Cloud Run.
4. The backend verifies the token with Firebase Admin SDK and checks authorization.
5. The backend reads and writes pet listings and conversations in Cloud Firestore.
6. The backend stores and serves pet photos and chat attachments using Firebase Cloud Storage.
7. AI requests go from the frontend to the backend, then to the CrewAI worker and Gemini. Results return to the frontend for review.

Private database and conversation operations are handled by the backend.

---

## Technology

| Area | Technology |
| --- | --- |
| Frontend framework | React |
| Frontend language | TypeScript |
| Frontend tooling | Vite |
| Routing | React Router |
| Maps | Leaflet, React Leaflet |
| Icons | Lucide React |
| Authentication | Firebase Authentication |
| Backend framework | Express 5 |
| Backend language | TypeScript |
| Database | Cloud Firestore |
| File storage | Firebase Cloud Storage |
| Backend Firebase access | Firebase Admin SDK |
| AI orchestration | CrewAI |
| AI worker API | FastAPI |
| Generative AI | Gemini API |
| Container | Docker |
| Frontend hosting | Vercel |
| Backend hosting | Google Cloud Run |
| Backend build and deployment | Google Cloud Build |
| Source control | Git and GitHub |

---

## Repository structure

```text
petluvia/
├── client/                           # React + Vite frontend
│   ├── public/assets/                # Website images and videos
│   ├── src/
│   │   ├── App.tsx                   # Routes, shared layout, auth, pet pages, map, settings
│   │   ├── AppShowcase.tsx           # Landing-page product showcase
│   │   ├── LandingPage.tsx           # Landing-page content and navigation
│   │   ├── Messages.tsx              # Inbox and private conversation UI
│   │   ├── OurSolution.tsx           # Landing-page solution section
│   │   ├── ReviewsSection.tsx        # Landing-page reviews section
│   │   ├── WhyItMatters.tsx          # Landing-page information section
│   │   ├── main.tsx                  # React application entry point
│   │   ├── lib/
│   │   │   ├── api.ts                # API client and shared pet types
│   │   │   └── auth.tsx              # Firebase Auth setup and React auth context
│   │   ├── app-ui.css                # Main application and shared page styles
│   │   ├── index.css                 # Global styles
│   │   ├── landing.css               # Landing-page styles
│   │   └── react-app.css             # React page, pet, map, and chat styles
│   ├── .env.example                  # Safe frontend configuration template
│   ├── firebase.json                 # Firebase-related frontend configuration
│   ├── index.html                    # Vite HTML entry point
│   ├── vercel.json                   # Vercel build output and SPA rewrite
│   ├── vite.config.ts                # Vite configuration
│   └── package.json                  # Frontend dependencies and scripts
│
├── server/                           # Express API and AI worker container
│   ├── ai-agents/
│   │   ├── main.py                   # FastAPI worker and four CrewAI tasks
│   │   ├── requirements.txt          # Python worker dependencies
│   │   └── README.md                 # AI worker setup notes
│   ├── scripts/
│   │   └── migrate-pets-to-firestore.ts
│   ├── src/
│   │   ├── config/config.ts          # Backend environment and CORS configuration
│   │   ├── controllers/              # HTTP request handlers
│   │   ├── middleware/               # Authentication and error handling
│   │   ├── models/pet.model.ts       # Pet listing data types
│   │   ├── routes/                   # API route definitions
│   │   ├── services/                 # Firebase, pet, conversation, and AI logic
│   │   └── server.ts                 # Express app setup and AI worker startup
│   ├── tests/                        # Backend tests
│   ├── .env.example                  # Safe backend configuration template
│   ├── Dockerfile                    # Backend and AI worker container image
│   ├── eslint.config.mjs             # Backend lint configuration
│   ├── tsconfig.json                 # Backend TypeScript configuration
│   └── package.json                  # Backend dependencies and scripts
│
├── docs/
│   └── images/
│       └── petluvia-architecture-workflow.png
├── .github/
│   └── workflows/ci.yml              # GitHub Actions checks
├── .gitignore
├── LICENSE
└── README.md
```

### Main source file responsibilities

#### Frontend

- `client/src/App.tsx` defines page routes, shared navigation and footer, authentication UI, pet pages, map, settings, and page-level interactions.
- `client/src/LandingPage.tsx` renders the landing page.
- `client/src/Messages.tsx` renders the inbox and private chat interface.
- `client/src/AppShowcase.tsx`, `WhyItMatters.tsx`, `OurSolution.tsx`, and `ReviewsSection.tsx` provide landing-page sections.
- `client/src/lib/auth.tsx` initializes Firebase Authentication and exposes account state and auth actions to React components.
- `client/src/lib/api.ts` defines the API request helper and shared pet data types.
- `client/src/main.tsx` starts the React application.
- `client/src/*.css` contains the global, landing-page, and application UI styles.
- `client/vercel.json` configures Vercel’s frontend build output and client-side route fallback.
- `client/vite.config.ts` configures the Vite development and production build.

#### Backend

- `server/src/server.ts` configures Express and starts or connects to the Python AI worker.
- `server/src/routes/` maps API paths to controller functions.
- `server/src/controllers/pets.controller.ts` handles pet listings and adoption requests.
- `server/src/controllers/conversation.controller.ts` handles inbox, messages, read receipts, media, and live updates.
- `server/src/controllers/ai.controller.ts` handles AI status and task requests.
- `server/src/controllers/users.controller.ts` handles authenticated user avatar uploads.
- `server/src/middleware/auth.middleware.ts` verifies Firebase ID tokens and applies access checks.
- `server/src/middleware/error-handler.middleware.ts` formats API errors.
- `server/src/services/firebase.service.ts` configures Firebase Admin, Firestore, and Storage access.
- `server/src/services/pet.service.ts` manages pet listings and adoption request data.
- `server/src/services/conversation.service.ts` manages conversations and messages.
- `server/src/services/ai-model.service.ts` connects the Express API to the AI worker.
- `server/src/models/pet.model.ts` defines backend pet listing types.
- `server/ai-agents/main.py` defines the FastAPI worker and four CrewAI tasks.
- `server/Dockerfile` builds a container with the Express backend and Python AI worker.

---

## API overview

All API paths are prefixed with `/api`.

| Endpoint | Purpose |
| --- | --- |
| `GET /pets` | Get public pet listings |
| `GET /pets/:id` | Get one pet listing |
| `POST /pets` | Create a listing; authentication required |
| `PUT /pets/:id` | Update an authorized listing |
| `DELETE /pets/:id` | Delete an authorized listing |
| `POST /pets/adoption-requests` | Create an adoption request |
| `GET /pets/adoption-requests` | Get adoption requests for the signed-in user |
| `PUT /pets/adoption-requests/:requestId` | Manage an adoption request; admin access required |
| `GET /conversations` | Get the signed-in user’s inbox |
| `POST /conversations` | Create a conversation with its first message |
| `GET /conversations/:conversationId` | Get a conversation the user participates in |
| `GET /conversations/:conversationId/messages` | Get conversation messages |
| `POST /conversations/:conversationId/messages` | Send a text message |
| `POST /conversations/:conversationId/messages/media` | Send an image or video attachment |
| `POST /conversations/:conversationId/messages/read` | Mark messages as read |
| `GET /conversations/:conversationId/stream` | Stream conversation updates |
| `GET /ai/status` | Get AI service status |
| `POST /ai/analyze-image` | Analyze an uploaded pet image |
| `POST /ai/write` | Draft or improve a pet description |
| `POST /ai/proofread` | Proofread text |
| `POST /ai/translate` | Translate a description |
| `POST /users/me/avatar` | Upload the signed-in user’s profile image |

Protected API requests use a Firebase ID token in the `Authorization: Bearer <token>` header.

---

## Configuration

### Frontend

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Backend API base URL, including `/api`. |

### Backend

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | Runtime environment, such as `production`. |
| `PORT` | HTTP port used by the Express service. |
| `CORS_ORIGIN` | Allowed frontend origin or comma-separated origins. |
| `PET_STORAGE_BACKEND` | Storage mode. Use `firestore` for production. |
| `FIREBASE_STORAGE_BUCKET` | Firebase Storage bucket name. |
| `GOOGLE_APPLICATION_CREDENTIALS` | Optional path to local Google credentials. Production should use a Cloud Run service account. |
| `GEMINI_API_KEY` | Gemini credential. Keep it in a secret manager in production. |
| `GEMINI_MODEL` | Gemini model used by the AI worker. |
| `AI_AGENT_PORT` | Port for the Python worker. |
| `AI_AGENT_VENV` | Python environment path used by the backend process. |
| `AI_AGENT_SERVICE_URL` | Optional URL for a separately hosted AI worker. |

---

## Deployment overview

### Vercel frontend

1. Connect the GitHub repository to Vercel.
2. Set the project root directory to `client`.
3. Configure `VITE_API_URL` with the Cloud Run API URL ending in `/api`.
4. Add the production site domain to Firebase Authentication’s authorized domains.
5. Deploy the frontend.

### Google Cloud Run backend

1. Connect the GitHub repository to Cloud Build.
2. Configure the backend build to use `server/Dockerfile`.
3. Give the Cloud Run runtime service account the required Firestore and Storage permissions.
4. Configure production backend variables, including `CORS_ORIGIN` and `FIREBASE_STORAGE_BUCKET`.
5. Store `GEMINI_API_KEY` in Google Secret Manager and grant the Cloud Run service account access to that secret.
6. Deploy the backend and confirm that Vercel points to its API URL.

---

## Checks

The project includes client lint/build scripts, backend tests and lint/build scripts, and GitHub Actions CI.

From `client/`:

```bash
npm run lint
npm run build
```

From `server/`:

```bash
npm test
npm run lint
npm run build
```

AI generation calls require a configured Gemini key and are not suitable for ordinary CI runs.

---

## Security

- The backend verifies Firebase ID tokens for protected operations.
- Pet listing changes are checked against listing ownership and admin access.
- Conversation requests check that the signed-in user is a participant.
- Gemini credentials belong on the backend and should be supplied through Secret Manager in production.
- Never commit `.env` files, service-account files, private keys, or credentials.
- Firestore stores listing and conversation data. Firebase Cloud Storage stores uploaded media.
