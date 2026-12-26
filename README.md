<div align="center">

<img src="client/public/assets/images/PetLuvia__A_Little_Love_cd312681.png" alt="PETLUVIA logo" width="70">

<h1>PETLUVIA</h1>

<h3><em>Every little life deserves a big love.</em></h3>

<p><b>🏡 Adopt</b> &nbsp;•&nbsp; <b>🤝 Rehome</b> &nbsp;•&nbsp; <b>💬 Connect</b></p>

<p><sub>Bringing pet owners, adopters, rescuers, volunteers and shelters together.</sub></p>

<br>

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-DD2C00?style=for-the-badge&logo=firebase&logoColor=white)

![Gemini](https://img.shields.io/badge/Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Cloud Run](https://img.shields.io/badge/Cloud_Run-4285F4?style=for-the-badge&logo=googlecloud&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

<br>

[Architecture](#-architecture) •
[Features](#-features) •
[How It Works](#-how-it-works) •
[Tech Stack](#-tech-stack) •
[Structure](#-project-structure) •
[API](#-api-reference) •
[Setup](#-configuration) •
[Deploy](#-deployment)

</div>

---

## 🧩 Architecture

<div align="center">

![PETLUVIA architecture and workflow](petluvia-architecture-workflow.png)

*Source and deployment flow, shown separately from the live website and data flow.*

</div>

---

## ✨ Features

| | Feature | What you get |
| :---: | --- | --- |
| 🔐 | **Sign-in** | Email/password and Google sign-in with Firebase Authentication |
| 🐶 | **Pet listings** | Photos, animal information, health details and location |
| 🔎 | **Discovery** | Pet search, listing details and a map view |
| 🛡️ | **Access control** | Listing management with ownership and admin checks |
| 💬 | **Private messaging** | Read receipts plus image and video attachments |
| 📭 | **Clean inbox** | A conversation is created only when the first message is sent |

### 🤖 AI-assisted listing tools

| Agent | What it does |
| --- | --- |
| 📸 **Image Agent** | Suggests visible pet details from an uploaded photo |
| ✍️ **Writer Agent** | Drafts or improves a pet description |
| 🔍 **Proofreader Agent** | Checks grammar and spelling |
| 🌍 **Translator Agent** | Translates a description |

> [!NOTE]
> You can review and edit every AI suggestion before using it. AI features need the backend worker and Gemini credentials to be configured. Manual listing entry is always available.

---

## 🔄 How It Works

### Live website and data flow

```mermaid
flowchart LR
    U([👤 User]) --> F[React app<br/>Vercel]
    F <--> A[Firebase Auth]
    F <-->|API + ID token| B[Express API<br/>Cloud Run]
    B <--> D[(Cloud Firestore)]
    B <--> S[(Cloud Storage)]
    B <--> W[CrewAI worker]
    W <--> G[Gemini API]
```

1. A user opens the React website hosted on Vercel.
2. Firebase Authentication signs the user in and issues an ID token.
3. The frontend sends API requests with that token to the Express API on Cloud Run.
4. The backend verifies the token with the Firebase Admin SDK and checks authorization.
5. Pet listings and conversations are read from and written to Cloud Firestore.
6. Pet photos and chat attachments are stored in and served from Firebase Cloud Storage.
7. AI requests travel through the backend to the CrewAI worker and Gemini, then return for review.

Private database and conversation operations are handled by the backend.

### Source code and deployment flow

```mermaid
flowchart LR
    Dev([👩‍💻 Developer]) -->|push| GH[GitHub]
    GH -->|client/| V[Vercel<br/>Frontend]
    GH -->|server/| CB[Cloud Build<br/>Docker image]
    CB --> CR[Cloud Run<br/>Backend]
```

| Console | Manages |
| --- | --- |
| **Vercel Dashboard** | Frontend deployment and environment configuration |
| **Google Cloud Console** | Cloud Run, Cloud Build, IAM, Secret Manager and backend configuration |
| **Firebase Console** | Authentication, Firestore and Storage |

These consoles are management tools. Users only interact with the website.

---

## 🧰 Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React, TypeScript, Vite, React Router |
| **Maps and icons** | Leaflet, React Leaflet, Lucide React |
| **Backend** | Express 5, TypeScript, Firebase Admin SDK |
| **Data and auth** | Firebase Authentication, Cloud Firestore, Firebase Cloud Storage |
| **AI** | CrewAI, FastAPI, Gemini API |
| **DevOps** | Git, GitHub, Docker, Google Cloud Build |
| **Hosting** | Vercel (frontend), Google Cloud Run (backend) |

---

## 📁 Project Structure

<details>
<summary><b>Click to expand the repository tree</b></summary>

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
├── main/
│   └── petluvia-architecture-workflow.png
├── .github/
│   └── workflows/ci.yml              # GitHub Actions checks
├── .gitignore
├── LICENSE
└── README.md
```

</details>

<details>
<summary><b>Frontend file responsibilities</b></summary>
<br>

| File | Responsibility |
| --- | --- |
| `client/src/App.tsx` | Routes, navigation, footer, auth UI, pet pages, map, settings and page interactions |
| `client/src/LandingPage.tsx` | Landing page |
| `client/src/Messages.tsx` | Inbox and private chat interface |
| `client/src/AppShowcase.tsx`, `WhyItMatters.tsx`, `OurSolution.tsx`, `ReviewsSection.tsx` | Landing-page sections |
| `client/src/lib/auth.tsx` | Firebase Auth setup, account state and auth actions |
| `client/src/lib/api.ts` | API request helper and shared pet types |
| `client/src/main.tsx` | Application entry point |
| `client/src/*.css` | Global, landing-page and application styles |
| `client/vercel.json` | Vercel build output and client-side route fallback |
| `client/vite.config.ts` | Vite development and production build |

</details>

<details>
<summary><b>Backend file responsibilities</b></summary>
<br>

| File | Responsibility |
| --- | --- |
| `server/src/server.ts` | Configures Express and starts or connects to the Python AI worker |
| `server/src/routes/` | Maps API paths to controllers |
| `server/src/controllers/pets.controller.ts` | Pet listings and adoption requests |
| `server/src/controllers/conversation.controller.ts` | Inbox, messages, read receipts, media and live updates |
| `server/src/controllers/ai.controller.ts` | AI status and task requests |
| `server/src/controllers/users.controller.ts` | Authenticated avatar uploads |
| `server/src/middleware/auth.middleware.ts` | ID token verification and access checks |
| `server/src/middleware/error-handler.middleware.ts` | API error formatting |
| `server/src/services/firebase.service.ts` | Firebase Admin, Firestore and Storage access |
| `server/src/services/pet.service.ts` | Pet listing and adoption request data |
| `server/src/services/conversation.service.ts` | Conversations and messages |
| `server/src/services/ai-model.service.ts` | Connects Express to the AI worker |
| `server/src/models/pet.model.ts` | Pet listing types |
| `server/ai-agents/main.py` | FastAPI worker and four CrewAI tasks |
| `server/Dockerfile` | Container with the Express backend and Python AI worker |

</details>

---

## 🔌 API Reference

All paths are prefixed with `/api`. Protected requests send a Firebase ID token:

```http
Authorization: Bearer <token>
```

<details open>
<summary><b>🐾 Pets and adoption</b></summary>
<br>

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/pets` | Get public pet listings |
| `GET` | `/pets/:id` | Get one listing |
| `POST` | `/pets` | Create a listing (authentication required) |
| `PUT` | `/pets/:id` | Update an authorized listing |
| `DELETE` | `/pets/:id` | Delete an authorized listing |
| `POST` | `/pets/adoption-requests` | Create an adoption request |
| `GET` | `/pets/adoption-requests` | Get the signed-in user's requests |
| `PUT` | `/pets/adoption-requests/:requestId` | Manage a request (admin only) |

</details>

<details>
<summary><b>💬 Conversations</b></summary>
<br>

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/conversations` | Get the inbox |
| `POST` | `/conversations` | Create a conversation with its first message |
| `GET` | `/conversations/:conversationId` | Get a conversation you participate in |
| `GET` | `/conversations/:conversationId/messages` | Get messages |
| `POST` | `/conversations/:conversationId/messages` | Send a text message |
| `POST` | `/conversations/:conversationId/messages/media` | Send an image or video |
| `POST` | `/conversations/:conversationId/messages/read` | Mark messages as read |
| `GET` | `/conversations/:conversationId/stream` | Stream conversation updates |

</details>

<details>
<summary><b>🤖 AI and users</b></summary>
<br>

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/ai/status` | Get AI service status |
| `POST` | `/ai/analyze-image` | Analyze a pet image |
| `POST` | `/ai/write` | Draft or improve a description |
| `POST` | `/ai/proofread` | Proofread text |
| `POST` | `/ai/translate` | Translate a description |
| `POST` | `/users/me/avatar` | Upload a profile image |

</details>

---

## 🔧 Configuration

Start from the `.env.example` files in `client/` and `server/`.

### Frontend

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Backend API base URL, including `/api` |

### Backend

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | Runtime environment, such as `production` |
| `PORT` | HTTP port for the Express service |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated |
| `PET_STORAGE_BACKEND` | Storage mode (use `firestore` in production) |
| `FIREBASE_STORAGE_BUCKET` | Firebase Storage bucket name |
| `GOOGLE_APPLICATION_CREDENTIALS` | Optional local credentials path. Use a service account in production |
| `GEMINI_API_KEY` | Gemini credential. Keep it in a secret manager in production |
| `GEMINI_MODEL` | Gemini model used by the AI worker |
| `AI_AGENT_PORT` | Python worker port |
| `AI_AGENT_VENV` | Python environment path used by the backend |
| `AI_AGENT_SERVICE_URL` | Optional URL for a separately hosted AI worker |

---

## 🚀 Deployment

### ▲ Frontend on Vercel

1. Connect the GitHub repository to Vercel.
2. Set the project root directory to `client`.
3. Set `VITE_API_URL` to the Cloud Run API URL ending in `/api`.
4. Add the production domain to Firebase Authentication's authorized domains.
5. Deploy.

### ☁️ Backend on Google Cloud Run

1. Connect the GitHub repository to Cloud Build.
2. Configure the build to use `server/Dockerfile`.
3. Give the Cloud Run service account the required Firestore and Storage permissions.
4. Set production variables, including `CORS_ORIGIN` and `FIREBASE_STORAGE_BUCKET`.
5. Store `GEMINI_API_KEY` in Secret Manager and grant the service account access to it.
6. Deploy, then confirm that Vercel points to the backend's API URL.

---

## ✅ Checks

GitHub Actions runs CI. To run the checks locally:

```bash
# Frontend
cd client
npm run lint
npm run build

# Backend
cd ../server
npm test
npm run lint
npm run build
```

> [!IMPORTANT]
> AI generation calls need a configured Gemini key and are not suitable for ordinary CI runs.

---

## 🔐 Security

- ✔️ Firebase ID tokens are verified for protected operations.
- ✔️ Listing changes are checked against ownership and admin access.
- ✔️ Conversation requests confirm the user is a participant.
- ✔️ Gemini credentials stay on the backend, supplied through Secret Manager in production.
- ✔️ Listing and conversation data live in Firestore, and media in Cloud Storage.

> [!WARNING]
> Never commit `.env` files, service-account files, private keys or credentials.

---

## 📄 License

See [LICENSE](LICENSE) for details.

<div align="center">

---

**Made with 🧡 for every paw looking for a home.**

⭐ *If you like PETLUVIA, give the repo a star!*

</div>
