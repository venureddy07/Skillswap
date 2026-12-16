# SkillSwap

**Learn Something. Teach Something. Grow Together.**

SkillSwap is a full-stack peer-to-peer student skill exchange web application built with React, TypeScript, Tailwind CSS, Express, Socket.IO, Prisma ORM, and PostgreSQL. Students share skills they can teach, list skills they want to learn, discover reciprocal matches, negotiate skill exchanges, chat in real time, leave verified peer reviews, and track everything from a live dashboard.

---

## 1. Project Overview

- **Concept:** Connect college and university students for collaborative skill exchanges without monetary transactions.
- **Core Loop:** Register -> Build Student Profile & Skill Inventory -> Explore & Discover Reciprocal Matches -> Send/Accept Exchange Requests -> Coordinate in Real-Time Chat -> Complete Exchange -> Submit 5-Star Peer Review.
- **Target Audience:** College students, university learners, beginners exploring new skills, and student mentors.

---

## 2. Features

1. **Authentication & Session Security:** Registration, login, logout with server-side `tokenVersion` revocation, bcrypt password hashing (`12` rounds), Zod request validation, JWT authentication middleware, and rate limiting.
2. **Student Profiles:** Public & private profile endpoints, profile completion calculator, avatar URL with initials fallback, academic fields (college, course, year of study), bio, and schedule availability.
3. **Skill Management & Exploration:** Canonical seeded skills across 12 categories (`TEACH` / `LEARN` types, proficiency levels, descriptions), search, and category filtering.
4. **Intelligent Rule-Based Matching:** Deterministic 100-point scoring engine (`60` reciprocal/one-way compatibility, `20` proficiency fit, `20` availability overlap) with transparent score breakdowns and natural-language explanations.
5. **Exchange Request Lifecycle:** Send, cancel, accept, and reject proposals; prevent duplicate active requests; atomic Prisma transactions converting accepted requests into `ACTIVE` exchanges; complete or cancel tracking.
6. **Real-Time Messaging & Persistent Notifications:** One-to-one Socket.IO + REST chat restricted to students sharing an `ACTIVE`/`COMPLETED` exchange, conversation participant authorization, read receipts, unread badges, and idempotent real-time + REST notifications.
7. **Reviews, Account Settings & Live Dashboard:** Verified 1–5 star peer feedback restricted to `COMPLETED` exchanges (one review per participant), public profile reputation summaries, persisted timezone & availability preferences, password rotation (revoking prior tokens & sockets), and live aggregated dashboard metrics.

---

## 3. System Architecture

- **Frontend (SPA):** React 19 + Vite + TypeScript + Tailwind CSS. Route-level code splitting via `React.lazy` and `Suspense`; `Socket.IO` client (`RealtimeProvider`) is mounted only inside the authenticated workspace shell so public pages load minimal JavaScript.
- **Backend (REST + WebSockets):** Express REST API (`/api/v1`) paired with Socket.IO sharing a single Node HTTP server and unified JWT + `tokenVersion` authentication against PostgreSQL via Prisma Client.
- **Database:** Normalized PostgreSQL 17 schema managed with Prisma migrations, referential foreign keys, composite unique constraints (`UserSkill`, `Review`, `ConversationParticipant`, `Conversation.participantPairKey`), and targeted query indexes.

---

## 4. Technology Stack

- **Frontend:** React 19, Vite 7, TypeScript, Tailwind CSS, React Router 7, React Hook Form, Zod, Axios, Socket.IO Client, Lucide React
- **Backend:** Node.js, Express 4, TypeScript, Socket.IO 4, Prisma ORM 6, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, `express-rate-limit`
- **Database & Infrastructure:** PostgreSQL 17, Docker / Docker Compose, Nginx (production reverse proxy + SPA host)

---

## 5. Project Folder Structure

```text
skillswap/
├── backend/
│   ├── Dockerfile                 # Multi-stage production API image
│   ├── .env.example               # Backend environment template
│   ├── prisma/
│   │   ├── migrations/            # Versioned Prisma SQL migrations
│   │   ├── schema.prisma          # Normalized PostgreSQL schema
│   │   └── seed.ts                # Canonical skills & demo student seed script
│   └── src/
│       ├── config/                # Env validation (strict in production) & Prisma singleton
│       ├── controllers/           # HTTP route controllers
│       ├── middleware/            # JWT auth (+ tokenVersion), role guard, Zod, rate limiters, errors
│       ├── realtime/              # Socket.IO server auth/room checks & event emitters
│       ├── routes/                # Express /api/v1 routers
│       ├── services/              # Domain business logic & matching engine
│       ├── types/                 # Express request augmentations
│       ├── utils/                 # JWT helpers, AppError, matchingEngine, profileCompletion
│       └── validators/            # Zod schemas
├── frontend/
│   ├── Dockerfile                 # Multi-stage Vite build + Nginx server
│   ├── nginx.conf                 # /api & /socket.io proxy + SPA fallback
│   ├── .env.example               # Frontend build-time environment template
│   └── src/
│       ├── components/            # Reusable UI primitives, modals, guards, rating widgets
│       ├── context/               # AuthContext & RealtimeContext
│       ├── hooks/                 # useAuth & useRealtime
│       ├── layouts/               # PublicLayout, AppLayout, ProtectedWorkspace
│       ├── pages/                 # Route-split feature pages
│       ├── services/              # Axios instance + domain API clients
│       ├── types/                 # Frontend TypeScript domain interfaces
│       └── utils/                 # Classname & formatting helpers
├── docker-compose.yml             # Local PostgreSQL 17 development service
├── docker-compose.prod.yml        # Full-stack production Compose topology
├── .env.example                   # Root development/deployment environment template
├── .gitignore                     # Excludes .env files, build outputs, node_modules
└── README.md
```

---

## 6. Database Setup

### Local Development (Docker PostgreSQL)

1. Copy `.env.example` to root `.env` and `backend/.env` with a local development `POSTGRES_PASSWORD` and matching `DATABASE_URL` (`127.0.0.1:5433`).
2. Start PostgreSQL:
   ```bash
   docker compose up -d --wait
   ```
3. Run migrations and generate Prisma Client:
   ```bash
   cd backend
   npm install
   npx prisma generate
   npx prisma migrate deploy
   ```

### Seeding Demonstration Data

```bash
cd backend
npm run db:seed
```

Seeded demo accounts (password: `DemoPass123!`):
- `demo.ananya@skillswap.edu`
- `demo.lucas@skillswap.edu`
- `demo.maya@skillswap.edu`

---

## 7. Environment Configuration

Required environment variables (never commit real `.env` files):

| Variable | Location | Description |
| :--- | :--- | :--- |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Root `.env` | PostgreSQL container credentials |
| `NODE_ENV` | `backend/.env` | `development`, `test`, or `production` |
| `PORT` | `backend/.env` | API HTTP port (`5000`) |
| `CLIENT_URL` | `backend/.env` | Allowed CORS origin(s), comma-separated |
| `DATABASE_URL` | `backend/.env` | PostgreSQL connection URI |
| `JWT_SECRET` | `backend/.env` | Signing secret (**minimum 32 random chars in production**) |
| `JWT_EXPIRES_IN` | `backend/.env` | JWT lifetime (e.g. `7d`) |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS` | `backend/.env` | Express rate limit configuration |
| `VITE_API_URL` | `frontend/.env` | API base URL (`/api/v1` with Vite/Nginx proxy, or full API URL) |
| `VITE_SOCKET_URL` | `frontend/.env` | Optional Socket.IO origin override (empty for same-origin proxy) |

---

## 8. Local Development Instructions

```bash
# Terminal 1 — Start PostgreSQL and Backend API
docker compose up -d --wait
cd backend
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev

# Terminal 2 — Start Frontend Vite Dev Server
cd frontend
npm install
npm run dev
```

- Frontend dev server: `http://localhost:5173` (proxies `/api` and `/socket.io` to `http://localhost:5000`)
- Backend health endpoint: `http://localhost:5000/api/v1/health`

---

## 9. Testing Instructions

```bash
# Typechecks & Production Builds
cd backend && npm run typecheck && npm run build
cd ../frontend && npm run typecheck && npm run build
```

All end-to-end API, Socket.IO, session revocation, and browser QA checks run against the local PostgreSQL + compiled backend + frontend stack (verification scripts in conversation scratch directory test Auth, Profiles, Skills, Matching, Exchanges, Messaging/Notifications, Reviews/Settings/Dashboard, and full 5-workflow integration).

---

## 10. Production Build Instructions

```bash
# Build Backend TypeScript -> dist/
cd backend
npm ci
npx prisma generate
npm run build

# Build Frontend Static Assets -> dist/
cd ../frontend
npm ci
npm run build
```

Verify `backend/dist/server.js` and `frontend/dist/index.html` exist without TypeScript errors.

---

## 11. Deployment Preparation (Docker Compose Production)

`docker-compose.prod.yml` orchestrates PostgreSQL 17, the Node backend (running `npx prisma migrate deploy` automatically before boot), and Nginx serving the React SPA with `/api/` and `/socket.io/` proxied to the backend:

1. Create a production `.env` file alongside `docker-compose.prod.yml` with strong `POSTGRES_PASSWORD`, strong `JWT_SECRET` (>= 32 characters), and your production `CLIENT_URL` (e.g. `https://skillswap.example.com`).
2. Build and start the production stack:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
3. Run optional initial skill/demo seeding inside the backend container if starting from a fresh database:
   ```bash
   docker compose -f docker-compose.prod.yml exec backend npx tsx prisma/seed.ts
   ```
4. Verify health: `GET /api/v1/health` returns `status: "ok"` and `database: "connected"`.

---

## 12. Security Considerations

- **JWT & Session Revocation:** Every `User` carries an indexed `tokenVersion` validated on both HTTP (`authenticate` middleware) and Socket.IO handshakes. `POST /api/v1/auth/logout` and `PATCH /api/v1/settings/password` atomically increment `tokenVersion` and disconnect active user sockets (`io.in('user:' + userId).disconnectSockets(true)`), immediately invalidating older tokens.
- **Passwords & Validation:** `bcryptjs` (`12` rounds), strict `.strict()` Zod body validation, generic login errors with constant-time dummy hash check, and strict exclusion of `passwordHash` / `resetToken` across all responses.
- **Transport & Edge Hardening:** Helmet headers, configurable CORS origins, `trust proxy` enabled in production, JSON body limit (`1mb`), Express rate limiters (`apiLimiter`, `authLimiter`, `messageLimiter`), and Socket.IO per-user sliding-window rate limiting.
- **Authorization:** Participant/ownership checks enforced server-side on profiles, skills, requests, exchanges, conversations, socket rooms, notifications, and reviews; `reviewerId`/`senderId` always derived from authenticated `req.user.id`.

---

## 13. Known Limitations

- **Single-Instance Socket.IO Adapter:** Socket.IO currently uses the built-in in-memory adapter and an in-memory per-user message throttle map. Multi-instance horizontal scaling behind a load balancer requires adding `@socket.io/redis-adapter` and sticky sessions (intentional tradeoff to avoid unneeded infrastructure for single-instance deployment).
- **Automated Password Reset Email Delivery:** `User.resetToken` schema columns exist, and `/forgot-password` provides validated UX guidance without sending real outbound email because no SMTP/email provider is configured.
- **Notification Channel Preferences:** Account Settings persists schema-backed schedule preferences (`timezone`, `availabilitySlots`) rather than per-channel email/push opt-out toggles.
