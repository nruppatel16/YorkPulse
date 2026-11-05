# YorkPulse

A campus platform for York University students, gated to verified `@yorku.ca` accounts. It has course chat rooms for all 7,706 York courses, a student marketplace, an activity buddy finder (Side Quests), a gig board (Quick Gigs), an anonymous forum (The Vault), residence channels and direct messaging. It runs as a website and as an iOS app.

- Web: https://www.yorkpulse.com
- API: https://api.yorkpulse.com

---

## Contents

1. [System Overview](#1-system-overview)
2. [Tech Stack](#2-tech-stack)
3. [Production Infrastructure](#3-production-infrastructure)
4. [Backend Architecture](#4-backend-architecture)
5. [Database](#5-database)
6. [Authentication](#6-authentication)
7. [Abuse Protection and Rate Limiting](#7-abuse-protection-and-rate-limiting)
8. [Realtime Messaging](#8-realtime-messaging)
9. [File Storage](#9-file-storage)
10. [AI Services](#10-ai-services)
11. [Push Notifications](#11-push-notifications)
12. [Activity Analytics Pipeline](#12-activity-analytics-pipeline)
13. [Scheduled Jobs](#13-scheduled-jobs)
14. [Frontend Architecture](#14-frontend-architecture)
15. [iOS App](#15-ios-app)
16. [CI/CD](#16-cicd)
17. [Repository Layout](#17-repository-layout)
18. [Local Development](#18-local-development)
19. [Configuration Reference](#19-configuration-reference)

---

## 1. System Overview

```mermaid
flowchart LR
    subgraph Clients
        W[Web browser<br/>Next.js on Vercel]
        I[iOS app<br/>Capacitor WKWebView]
    end

    subgraph AWS["AWS us-east-1"]
        CF[CloudFront<br/>api.yorkpulse.com]
        AG[API Gateway<br/>HTTP API]
        L1[Lambda: yorkpulse-backend<br/>FastAPI + Mangum, arm64]
        L2[Lambda: yorkpulse-quest-cleanup]
        EB[EventBridge<br/>hourly schedule + 5 min warm-up]
        ECR[(ECR image)]
    end

    subgraph Supabase
        PG[(PostgreSQL<br/>via PgBouncer)]
        ST[Storage buckets]
        RT[Realtime]
    end

    R[(Upstash Redis)]
    G[Google Gemini 2.0 Flash]
    M[Resend / Gmail SMTP]
    P[Web Push VAPID / APNs]

    W -- HTTPS JSON --> CF
    I -- HTTPS JSON --> CF
    CF -- X-Origin-Verify header --> AG --> L1
    EB --> L1
    EB --> L2
    ECR -.image.-> L1 & L2
    L1 --> PG
    L2 --> PG
    L1 --> R
    L1 --> ST
    L1 --> G
    L1 --> M
    L1 --> P
    W & I -- WebSocket --> RT
    RT -. logical replication .- PG
    W & I -- image GET --> ST
```

The browser and iOS app talk to one REST API. Supabase handles the Postgres database, object storage and realtime change feeds. Redis holds short-lived state (OTP codes, rate-limit counters, IP blocks). Both Lambda functions run the same container image with different entry points.

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Frontend framework | Next.js 16 (App Router), React 19, TypeScript 5 |
| Styling / UI | Tailwind CSS 4, shadcn/ui on Radix primitives, Framer Motion, lucide-react, Sonner, Vaul |
| Client state | Zustand (auth, consent, UI stores, persisted) |
| Server state | TanStack Query 5 |
| Maps | Leaflet + react-leaflet, Esri World Gray Canvas tiles, custom York building polygons |
| Session replay | rrweb (opt-in only) |
| Mobile | Capacitor 8 (iOS), Next.js static export |
| Backend framework | FastAPI on Python 3.12, Pydantic v2, pydantic-settings |
| ORM / DB driver | SQLAlchemy 2.0 async, asyncpg |
| Migrations | Alembic (28 revisions) |
| Lambda adapter | Mangum (ASGI to API Gateway v2 payload) |
| Database | PostgreSQL (Supabase-hosted, PgBouncer transaction pooler) |
| Cache / counters | Redis (Upstash) |
| Object storage | Supabase Storage |
| Realtime | Supabase Realtime (`postgres_changes`) |
| Auth | Passwordless email OTP, HS256 JWT access + refresh tokens (python-jose) |
| Email | Resend API (primary), Gmail SMTP via aiosmtplib (fallback) |
| AI | Google Gemini 2.0 Flash (`google-generativeai`) |
| Push | pywebpush (VAPID) for web, APNs token auth over HTTP/2 (httpx) for iOS |
| Hosting | Vercel (frontend), AWS Lambda + API Gateway + CloudFront (backend) |
| CI/CD | GitHub Actions, AWS OIDC role, ECR |
| Security scanning | Bandit, pip-audit, Trivy, Checkov |
| IaC | Terraform (legacy ECS/ALB/WAF stack in `multicloud/infra/aws`, kept for restore) |

---

## 3. Production Infrastructure

### Request path

```
Client ─► CloudFront (api.yorkpulse.com)
            │  adds X-Origin-Verify: <shared secret>
            ▼
          API Gateway HTTP API (payload v2.0)
            ▼
          Lambda yorkpulse-backend  (app.handler.handler)
            ├─ warm-up event?        → 200 "warm" (skips Mangum)
            ├─ origin secret wrong?  → 403
            └─ Mangum → FastAPI ASGI app
```

- **Why API Gateway rather than a Lambda Function URL:** the AWS account rejects public, unauthenticated Function URL invocations. CloudFront OAC signing would need clients to pre-hash POST bodies. API Gateway calls Lambda through a normal service-principal resource policy, which avoids both problems.
- **Origin protection:** `app/handler.py` rejects any request without the CloudFront-injected `X-Origin-Verify` secret, so the API Gateway URL can't be called directly.
- **Cold starts:** an EventBridge rule sends `{"warmup": true}` every 5 minutes. The handler returns early on that event without starting the ASGI app.
- **Packaging:** `backend/Dockerfile.lambda` builds an arm64 container image on `public.ecr.aws/lambda/python:3.12-arm64`. A container image avoids the 250 MB unzipped zip limit, which `google-generativeai` and its dependencies would exceed.
- **Migrations** run once per deploy from CI (`alembic upgrade head`), not on cold start. This avoids concurrent Alembic runs when several execution environments start at once.

### Frontend

Vercel serves the Next.js app (`vercel deploy --prod` from CI). Security headers (HSTS, X-Frame-Options, CSP and others) are set in `frontend/vercel.json`. Next image optimisation is off (`images.unoptimized`) because Supabase already serves suitably sized files and the Vercel Hobby plan caps optimised images.

### Legacy and restore paths

The project previously ran on Render, then on AWS ECS Fargate behind an ALB with WAF, and on Azure Container Apps. The Terraform for the ECS stack (VPC, ALB, ECS, ECR, WAF, Route 53, Secrets Manager, CloudWatch) remains in `multicloud/infra/aws`. The matching deploy jobs are commented out in `deploy.yml`. `multicloud/RESTORE.md` explains how to bring them back. The Lambda functions themselves are not managed by Terraform, and their environment variables are set directly on the functions.

---

## 4. Backend Architecture

```
backend/app/
├── main.py              FastAPI app, middleware stack, router registration
├── handler.py           Lambda entry (HTTP)
├── cleanup_handler.py   Lambda entry (scheduled jobs)
├── core/
│   ├── config.py        pydantic-settings, all env-driven config
│   ├── database.py      async engine, session factory, get_db dependency
│   ├── dependencies.py  auth dependencies (current user, admin guard)
│   └── middleware.py    Timing, RateLimit, ActivityLog middleware
├── api/routes/          one router per domain (19 routers)
├── models/              SQLAlchemy ORM models
├── schemas/             Pydantic request/response models
└── services/            integrations and domain logic
```

### Middleware stack

Starlette runs middleware in reverse order of registration, so the outermost layer comes first:

| Order | Middleware | Responsibility |
|---|---|---|
| 1 | `ActivityLogMiddleware` | One `activity_events` row per request (no-op unless `ACTIVITY_TRACKING_ENABLED`) |
| 2 | `RateLimitMiddleware` | IP blocklist, auto-block, global, per-IP and per-email limits (see section 7) |
| 3 | `TimingMiddleware` | Resolves the real client IP (`CF-Connecting-IP` → `X-Forwarded-For[0]` → socket), logs requests slower than 1 s, sets `X-Process-Time` |
| 4 | `CORSMiddleware` | Allows `yorkpulse.com`, `www.yorkpulse.com`, `localhost:3000`, `capacitor://localhost` |

OpenAPI docs (`/api/docs`) are only served when `DEBUG=true`.

### API surface (`/api/v1`)

| Router | Domain |
|---|---|
| `health` | Liveness probe, exempt from rate limits |
| `auth` | Signup, login, OTP verify and resend, token refresh, profile, student ID verification, admin login and user management |
| `vault` | Anonymous posts and comments, PII screening |
| `marketplace` | Listings, images, status |
| `transactions`, `reviews` | Marketplace purchase flow and ratings |
| `buddy` | Side Quests: requests, participants, approval, group chat |
| `map` | Geo data for the Side Quests map |
| `messaging` | DM requests, conversations, messages |
| `courses` | 7,706 course rooms, professor/section channels, channel creation votes |
| `residences` | Residence communities and channels |
| `gigs` | Gig offers/requests, responses, transactions, ratings |
| `reports`, `feedback` | User reports and product feedback |
| `push_notifications` | Web Push subscriptions and iOS device tokens |
| `dashboard` | Admin stats computed live from Postgres |
| `admin_personas` | Admin-managed seed accounts and their quests and conversations |
| `analytics` | Activity session start, batched events, replay chunks, consent |
| `admin_activity` | Per-user activity profiles for admins |

### Design conventions

- **Async throughout:** every route uses an `AsyncSession` from `get_db`. External HTTP calls use `httpx.AsyncClient`, and SMTP uses `aiosmtplib`.
- **Fire-and-forget side effects:** OTP email sends, push fan-out and tracking writes are wrapped so a failure is logged and never fails the user's request.
- **Fail-open on Redis loss:** rate limiting and OTP storage fall back to in-process memory when Redis is down. Upstream limits still apply, and the daily email budget fails open.
- **Admin stats are computed live** from operational tables. There is no warehouse or pre-aggregation job.

---

## 5. Database

PostgreSQL hosted on Supabase. The app connects directly with `postgresql+asyncpg://` through Supabase's PgBouncer **transaction pooler**. It does not use the Supabase client for queries.

### Connection pool (`core/database.py`)

| Setting | Value | Why |
|---|---|---|
| `pool_size` / `max_overflow` | 5 / 10 | Small per-Lambda pool; PgBouncer multiplexes across instances |
| `pool_pre_ping` | true | Detects connections dropped while a Lambda was frozen |
| `pool_recycle` | 1800 s | Avoids stale server-side connections |
| `statement_cache_size` | 0 | Required: prepared statements break under transaction pooling |
| `command_timeout` | 30 s | Query-level timeout |

### Schema (36 tables)

| Domain | Tables |
|---|---|
| Identity | `users`, `signup_attempts` |
| The Vault | `vault_posts`, `vault_comments` |
| Marketplace | `marketplace_listings`, `marketplace_transactions`, `marketplace_reviews`, `reviews` |
| Side Quests | `buddy_requests`, `buddy_participants`, `quest_messages` |
| Messaging | `conversations`, `messages` |
| Course Chat | `courses`, `course_channels`, `course_members`, `channel_members`, `course_messages`, `channel_creation_votes` |
| Residences | `residences`, `residence_channels`, `residence_members`, `residence_channel_members`, `residence_messages` |
| Quick Gigs | `gigs`, `gig_responses`, `gig_transactions`, `gig_ratings` |
| Moderation | `user_reports`, `user_feedback` |
| Push | `push_subscriptions` (web), `push_devices` (iOS) |
| Analytics | `activity_events`, `activity_sessions`, `tracking_consents`, `user_activity_profiles` |

Notes:

- Primary keys are UUIDs (`UUIDMixin`), and timestamps are timezone-aware.
- `users.is_persona` marks admin-seeded accounts used to bootstrap content. They are excluded from analytics profiles, and real users' Vault threads rank above them.
- Analytics tables use `ON DELETE CASCADE` on `user_id`, so deleting a user purges their tracking data.
- Course data is seeded from `backend/courses_seed.json`.
- Schema changes go through Alembic (`backend/alembic/versions`).

---

## 6. Authentication

Passwordless email OTP, restricted to `@yorku.ca` addresses (plus a configurable admin allowlist).

```mermaid
sequenceDiagram
    participant C as Client
    participant API as FastAPI
    participant R as Redis
    participant E as Resend / SMTP
    participant DB as Postgres

    C->>API: POST /auth/login {email}
    API->>API: rate limits (global, per-IP, per-email)
    API->>DB: user exists?
    API->>R: daily email budget INCR
    API->>R: SET otp:{email} (TTL 10 min), otp_pending marker
    API--)E: send OTP (background)
    C->>API: POST /auth/verify-otp {email, code}
    API->>R: check lockout, compare, consume (single use)
    API->>DB: load / create user
    API-->>C: access JWT (24 h) + refresh JWT (30 d)
```

- **OTP:** 6 digits from `secrets.choice`. Stored in Redis with a 10-minute TTL and deleted on successful verification. Repeated wrong attempts lock the email out.
- **Resend gating:** `resend-otp` only works if a signup or login ran for that email first (the `otp_pending` marker). Without this, the endpoint could be used to send mail to arbitrary addresses.
- **Tokens:** HS256 JWTs. Access tokens last 24 hours and refresh tokens 30 days. The client keeps them in a persisted Zustand store (localStorage on web, Capacitor Preferences on iOS).
- **Identity verification:** students can upload a student ID. Gemini reads the name from the card, and `email_validation` checks it against the name parts in the York email.
- **Admin:** `admin_emails` bypass York-domain validation. A password-based `/admin-login` exists with a global failed-attempt lockout.
- **App Store review:** one configurable email can sign in with a fixed code while a build is in review. It is disabled when unset.

---

## 7. Abuse Protection and Rate Limiting

Built after a March 2026 incident in which a botnet sent about 11k OTP requests and used up the email quota. Every layer uses Redis counters (`INCR` + `EXPIRE`):

| Layer | Scope | Default |
|---|---|---|
| Static blocklist | IP | `BLOCKED_IPS` → 403 |
| Auto-block | IP | 3 auth-limit violations in 10 min → blocked 15 min |
| Global OTP-send burst | Sitewide | 10 req / 10 s across signup, login and resend |
| Global OTP-send hourly | Sitewide | 80 req / hour |
| Global auth (verify, admin login) | Sitewide | 60 req / 10 s |
| Per-email auth | Email | 5 req / 60 s |
| Per-IP auth | IP | 30 req / 60 s (shared campus NAT) |
| General endpoints | IP or user | 30 req / 60 s |
| Daily email budget | Sitewide | 350 emails actually sent per ~24 h |
| Admin login lockout | Global | 5 wrong passwords → permanent block until cleared |

Global counters have no identity component, so they still apply when an attacker rotates IPs or invents new emails. The daily send budget is the final limit protecting the mail provider's quota. Whitelisted IPs skip every check, and `/health` is always exempt.

---

## 8. Realtime Messaging

Messages are **written through the REST API** and **delivered through Supabase Realtime**:

1. The client sends `POST /messaging/...`. FastAPI validates, authorises and inserts into Postgres.
2. Supabase Realtime streams the row change from Postgres logical replication.
3. Clients subscribe with `postgres_changes` on `messages:{conversationId}` (message list) and `conversations:{userId}` (inbox updates) in `hooks/useRealtimeMessages.ts`.
4. Recipients who aren't connected get a push notification from the backend.

All writes go through the API, so validation and moderation stay in one place. Supabase only handles fan-out.

---

## 9. File Storage

Supabase Storage, accessed server-side through `services/storage.py`:

| Bucket | Contents | Access |
|---|---|---|
| `avatars` | Profile photos | Public URL |
| `marketplace` | Listing and Vault images | Public URL |
| `chat-images` | Images in chats | Public URL |
| `student-ids` | ID verification uploads | Private, signed URLs only |

The service supports direct server upload and client upload URLs, and can delete objects by public URL. Images load straight from `*.supabase.co`. The project moved off AWS S3, and `services/s3.py` remains only as a legacy module.

---

## 10. AI Services

`services/gemini.py` wraps **Gemini 2.0 Flash**:

| Function | Used by | Purpose |
|---|---|---|
| `check_for_pii` | Vault posts, titles, comments | Blocks names, phone numbers, student numbers and similar details from anonymous posts |
| `moderate_content` | Not called yet | Implemented but no route uses it |
| `extract_name_from_id` | Student ID verification | Reads the name off an uploaded York ID card |

If no Gemini key is configured, the service is skipped and requests still succeed.

---

## 11. Push Notifications

`services/push_service.py` sends to two channels:

- **Web Push:** VAPID-signed via `pywebpush`, with subscriptions stored in `push_subscriptions`. Subscriptions that return 410 Gone are deleted automatically.
- **iOS (APNs):** token-based auth with a `.p8` key (ES256 JWT) over HTTP/2. Device tokens are stored in `push_devices`. The sandbox or production endpoint is chosen by `APNS_USE_SANDBOX`. Tokens that APNs reports as dead are deleted.

`send_push_to_user` targets one user, and `send_push_broadcast` sends admin announcements.

---

## 12. Activity Analytics Pipeline

Product analytics are built in-house on the existing Postgres database rather than a third-party SDK. **The whole pipeline is behind a kill switch (`ACTIVITY_TRACKING_ENABLED`, default off).**

```mermaid
flowchart LR
    subgraph Client
        CT[Consent store<br/>essential / analytics / replay]
        AT[ActivityTracker<br/>buffer 20 events or 10 s]
        RW[rrweb recorder<br/>15 s chunks, inputs masked]
    end
    subgraph API
        MW[ActivityLogMiddleware<br/>request-level]
        RH[Route handlers<br/>domain events]
        AN[/analytics/*/]
    end
    subgraph Postgres
        EV[(activity_events<br/>append-only)]
        SE[(activity_sessions<br/>replay JSON)]
        CO[(tracking_consents<br/>append-only ledger)]
        PR[(user_activity_profiles)]
    end
    CL[cleanup Lambda<br/>retention purge]
    ADM[Admin Activity tab]

    CT --> AT & RW
    AT -- POST /analytics/events --> AN --> EV
    RW -- POST /sessions/id/replay-chunk --> AN --> SE
    CT -- POST /analytics/consent --> AN --> CO
    MW --> EV
    RH --> EV
    ADM -- GET /admin/activity/profiles --> PR
    EV & SE --> PR
    CL -. delete expired .-> EV & SE
```

### Ingestion

| Source | `source` value | What it captures |
|---|---|---|
| `ActivityLogMiddleware` | `backend_middleware` | Method, path, status, latency and IP for every request (health and analytics routes excluded) |
| `activity_service.emit()` in routes | `backend_route` | Domain events such as login, Vault post or DM sent, linked by `entity_type`/`entity_id` |
| Frontend tracker | `frontend_explicit`, `frontend_pageview` | Page views and UI interactions, batched (flush at 20 events or 10 s) |
| rrweb | session replay | DOM recording, appended to `activity_sessions.replay_chunks` |

### Privacy controls

- **Metadata only:** events reference rows by ID, and message or post text is never written to the event log.
- **Consent-gated:** analytics and replay each need explicit opt-in. Every grant or withdrawal is appended to `tracking_consents` with a policy version, giving a PIPEDA-style audit trail.
- **Replay masking:** `maskAllInputs`, plus `rr-mask` / `rr-block` classes on Vault, DM and course-chat compose areas and on the student-ID flow. Replay never runs in the iOS app.
- **Retention:** events are kept 180 days and sessions 90 days, enforced by the hourly cleanup Lambda.
- **Erasure:** `ON DELETE CASCADE` from `users`.

### Aggregation and scoring

`services/activity_profile.py` rebuilds `user_activity_profiles` whenever an admin opens the Activity tab, using grouped SQL over the event, session and operational tables (persona accounts excluded). Each profile stores sessions, events, estimated replay time, days active in the last 30, most active hour and weekday, per-feature counts and a feature usage breakdown. Users are scored with a fixed rule-based formula rather than a model:

```
engagement_score = days_active_last_30 × 3 + content_created × 2 + total_events × 0.1
label: ≥50 power_user · ≥15 casual · ≥1 lurker · else dormant
```

---

## 13. Scheduled Jobs

The `yorkpulse-quest-cleanup` Lambda (`app/cleanup_handler.py`) runs **hourly via EventBridge Scheduler** from the same image as the API:

1. Marks Side Quests past their time as expired.
2. Deletes quests 7 days after completion.
3. Purges activity events and sessions older than their retention windows.

This used to be an in-process `asyncio` loop. It moved to its own function because Lambda freezes the execution environment between invocations, which stops a long-running loop.

---

## 14. Frontend Architecture

```
frontend/src/
├── app/            App Router pages: vault, marketplace, quests, gigs, courses,
│                   residences, messages, profile, admin, auth, privacy, terms
├── components/     shadcn/ui primitives, layout (AppShell), chat, modals, maps
├── mobile/         iOS-specific shell and screens
├── hooks/          TanStack Query hooks per domain + realtime + push
├── services/api.ts Typed REST client (token refresh, error handling)
├── stores/         Zustand: auth, consent, ui (persisted)
├── lib/            Supabase client, activity tracker, platform detection, map tiles
├── data/           York campus building coordinates and polygons
└── types/          Shared TypeScript types
```

- **Data flow:** components call domain hooks (`useVault`, `useMarketplace` and so on), which wrap TanStack Query around `services/api.ts`. Mutations invalidate query keys, and realtime events update the cache for chats.
- **Static-export-safe routing:** detail pages use query parameters (`/marketplace/view?id=…`) instead of dynamic segments (`/marketplace/[id]`). This lets the same routes work in the static iOS export.
- **Guards:** `ProfileCompletionGuard` and `NameSetupGuard` block the app until onboarding is done.
- **Maps:** Leaflet with Esri World Gray Canvas tiles (allowed in the CSP) and hand-drawn York building polygons for the Side Quests location picker.
- **Error boundaries:** `app/error.tsx` and `app/not-found.tsx`.

---

## 15. iOS App

- **Capacitor 8** wraps a static export of the same Next.js codebase (`BUILD_TARGET=mobile` → `output: "export"` into `out/`), bundle ID `com.yorkpulse.app`.
- The build-time `NEXT_PUBLIC_APP=ios` constant is inlined, so app-only UI is removed from the web bundle.
- Native plugins: Push Notifications (APNs), Geolocation, Haptics, Keyboard, Share, Splash Screen, Status Bar, App, Preferences (token storage).
- It uses the same production API, and CORS allows the `capacitor://localhost` origin.

```bash
cd frontend
npm run ios          # build:mobile → cap sync ios → open Xcode
```

---

## 16. CI/CD

### `deploy.yml`: push to `main` (or manual dispatch)

```
security-scan ──► deploy-backend-lambda ──► deploy-frontend
```

| Job | Steps |
|---|---|
| `security-scan` | Bandit (SAST), pip-audit (dependency CVEs), Trivy (container image), Checkov (Terraform). All non-blocking. |
| `deploy-backend-lambda` | AWS OIDC role (no stored keys) → buildx arm64 image → push to ECR tagged with the commit SHA → `alembic upgrade head` → update both Lambda functions → wait → smoke test `/api/v1/health` through CloudFront |
| `deploy-frontend` | `vercel deploy --prod` with `NEXT_PUBLIC_API_URL=https://api.yorkpulse.com` → smoke test `www.yorkpulse.com` |

Deploys run in a single `production` concurrency group and are never cancelled mid-run. Path filters limit runs to changes under `backend/`, `frontend/`, `multicloud/` or the workflows.

### `pr-check.yml`: pull requests

Runs the same security scan suite.

---

## 17. Repository Layout

```
yorkpulse/
├── backend/            FastAPI service, Alembic, Dockerfiles, seed data, scripts
├── frontend/           Next.js app, Capacitor iOS project
├── multicloud/         Terraform (AWS ECS stack), restore docs, decisions log
├── docs/               Architecture notes
├── docker-compose.yml  Local Postgres + Redis
└── .github/workflows/  deploy.yml, pr-check.yml
```

---

## 18. Local Development

```bash
# Infra
docker compose up -d              # Postgres + Redis

# Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env              # fill in values
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# Frontend
cd frontend
npm install
cp .env.example .env.local
npm run dev                       # http://localhost:3000
```

Set `DEBUG=true` to enable `/api/docs`.

---

## 19. Configuration Reference

### Backend

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | `postgresql+asyncpg://` URL (Supabase pooler) |
| `UPSTASH_REDIS_URL` | Redis connection |
| `JWT_SECRET_KEY` | HS256 signing key |
| `SUPABASE_URL`, `SUPABASE_KEY` | Storage (service key) and fallback auth |
| `RESEND_API_KEY` | Primary email transport |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Gmail SMTP fallback |
| `ADMIN_EMAIL`, `ADMIN_EMAILS`, `ADMIN_PASSWORD` | Alerts, York-domain bypass, admin login |
| `GEMINI_API_KEY` | AI moderation, PII and ID OCR |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Web Push |
| `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_PRIVATE_KEY`, `APNS_BUNDLE_ID`, `APNS_USE_SANDBOX` | iOS push |
| `CORS_ORIGINS` | Allowed origins |
| `ORIGIN_VERIFY_SECRET` | CloudFront origin header check (Lambda) |
| `ACTIVITY_TRACKING_ENABLED` | Analytics kill switch (default `false`) |
| `RATE_LIMIT_*`, `OTP_DAILY_EMAIL_BUDGET`, `BLOCKED_IPS` | Abuse controls (see section 7) |
| `APP_REVIEW_EMAIL`, `APP_REVIEW_CODE` | App Store review login |
| `DEBUG` | Enables API docs and SQL echo |

### Frontend

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | API base URL (inlined at build time) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Realtime subscriptions |
| `NEXT_PUBLIC_APP` | `ios` for the Capacitor build |
| `BUILD_TARGET` | `mobile` switches Next to static export |
