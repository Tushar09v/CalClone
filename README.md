# Cal.com Clone

This project is a full-stack Cal.com-inspired scheduling application built for demo and portfolio use. It lets a host define event types, manage weekly availability, publish public booking links, and review or cancel bookings from an admin dashboard.

## Live Demo Links

- Frontend: `https://your-frontend-url.example.com`  Update this after deployment.
- Backend API: `https://your-api-url.example.com/api`  Update this after deployment.
- Wake-up check: `https://your-api-url.example.com/api/health`  Use this before demos if Render has spun down.

## Tech Stack

- Frontend: React 18, React Router, Axios, Tailwind CSS, Lucide React, Vite
- Backend: Node.js, Express, Prisma ORM
- Database: PostgreSQL
- Tooling: npm, Nodemon, Concurrently
- Email integration: Resend

## Features Implemented

### Core

- Public booking pages generated from `/:username/:slug`
- Event type creation, editing, soft deletion, and unique slug validation
- Availability management with timezone selection and weekly schedules
- Booking slot generation based on host availability and event duration
- Booking creation with conflict protection and confirmation messaging
- Booking listing with upcoming and past tabs
- Booking cancellation flow with persistence and email cancellation hook
- Health check endpoint for service and database status

### Bonus

- Recursive request-body sanitization middleware for trimmed string inputs
- Global request logging with method, path, status code, and timing
- Rate limiting for booking creation requests
- Hardened environment-aware CORS configuration
- Loading skeletons for event type cards
- Axios response interceptor with normalized API error handling
- Friendly public 404 empty state for missing booking pages
- Event type form autofocus, escape-to-close, live slug preview, and slug-break warning
- Inline clipboard copy feedback with temporary check icon and tooltip
- Mobile hamburger navigation with slide-in sidebar overlay

## Local Setup Instructions

### Prerequisites

- Node.js 18 or newer
- npm 9 or newer
- PostgreSQL 14 or newer

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd calClone
```

### 2. Create environment files

Copy the example files and fill in real values.

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

On Windows PowerShell:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

### 3. Install dependencies

Install root, server, and client packages.

```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 4. Run database migrations

From the project root:

```bash
npm --prefix server exec prisma migrate deploy
```

For a brand-new local development database, you can also use:

```bash
npm --prefix server exec prisma migrate dev
```

### 5. Seed the database

```bash
npm --prefix server exec prisma db seed
```

### 6. Start the app

Run both frontend and backend together:

```bash
npm run dev
```

Or run them separately:

```bash
npm --prefix server run dev
npm --prefix client run dev
```

### 7. Open the application

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3001/api`
- Seeded public booking page example: `http://localhost:5173/johndoe/quick-sync`

## Environment Variables

| Variable | App | Required | Example | Description |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | Server | Yes | `postgresql://user:password@localhost:5432/calclone?schema=public` | PostgreSQL connection string used by Prisma |
| `PORT` | Server | Yes | `3001` | Express server port |
| `CLIENT_ORIGIN` | Server | Yes | `http://localhost:5173` | Allowed frontend origin in production CORS mode |
| `AUTH_SECRET` | Server | Yes in production, recommended locally | `replace-with-a-long-random-secret` | Secret used to sign authentication cookies |
| `RESEND_API_KEY` | Server | No for local demo, yes for real email sending | `re_xxxxxxxxxxxx` | API key for transactional email delivery |
| `VITE_API_BASE_URL` | Client | Yes | `http://localhost:3001/api` | Base API URL consumed by the React app |

## Database Schema

- `User`: stores the host account, including name, username, and email.
- `EventType`: stores meeting templates such as title, duration, slug, buffer time, and active status.
- `Availability`: stores recurring weekly availability for each day and the host timezone.
- `Booking`: stores guest bookings, start and end times, guest contact details, and booking status.
- `DateOverride`: stores one-off date exceptions for unavailable days or custom hours.

## Assumptions Made

- The admin dashboard is scoped to the currently authenticated user.
- Event types are soft-deleted by setting `isActive` to `false` so past booking references remain traceable.
- Public booking URLs follow the pattern `/:username/:slug`.
- Booking times are stored in UTC and converted for guests in the browser.
- Only one confirmed booking can exist for the same event type and start time.
- Local development uses `http://localhost:5173` as the browser origin.
- The seeded demo account is `johndoe`, which is used in booking-link previews and sample data.
- Hosts sign in to manage only their own event types, bookings, and availability.

## AI Tools Disclosure

Parts of the implementation and project polish were completed with assistance from OpenAI Codex/GPT-based tooling. All generated or assisted changes were reviewed, integrated, and adjusted within the codebase before finalizing the application.

## Free Deployment Guide

This monorepo is prepared for a fully free deployment setup:

- Database: Supabase PostgreSQL free tier
- Backend: Render free web service
- Frontend: Vercel free tier

### 1. Supabase Setup

1. Go to [supabase.com](https://supabase.com) and create a new project named `calcom-clone`.
2. Save the database password you choose during project creation.
3. In Supabase, open `Project Settings -> Database`.
4. Copy the connection string in URI format using port `5432`.
5. Set your server `DATABASE_URL` in this format:

```text
postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres
```

6. Prisma migrations create the tables, but Prisma does not natively manage the required partial index.
7. Open the Supabase SQL Editor and run this SQL manually:

```sql
CREATE UNIQUE INDEX IF NOT EXISTS bookings_no_double_book
ON bookings (event_type_id, start_time)
WHERE status = 'confirmed';
```

### 2. Render Backend Deployment

The backend deployment config is already included in [server/render.yaml](/C:/Users/mzntu/Downloads/calClone/server/render.yaml) and the Node version is pinned in [server/.nvmrc](/C:/Users/mzntu/Downloads/calClone/server/.nvmrc).

1. Push the repository to GitHub as a public repo.
2. Go to [render.com](https://render.com) and choose `New -> Web Service`.
3. Connect your GitHub account and select this repository.
4. Set `Root Directory` to `server`.
5. Confirm the build command:

```bash
npm install && npx prisma generate && npx prisma migrate deploy
```

6. Confirm the start command:

```bash
node src/index.js
```

7. Add these environment variables in the Render dashboard:

- `NODE_ENV=production`
- `DATABASE_URL=<your Supabase connection string>`
- `PORT=3001`
- `CLIENT_ORIGIN=https://placeholder.vercel.app`
- `AUTH_SECRET=<a-long-random-secret>`
- `RESEND_API_KEY=<your resend key>`

8. Deploy the service and note the assigned URL, for example `https://calcom-clone-api.onrender.com`.
9. After the first successful deploy, open the Render `Shell` tab and run:

```bash
node prisma/seed.js
```

### 3. Vercel Frontend Deployment

The frontend deployment config is already included in [client/vercel.json](/C:/Users/mzntu/Downloads/calClone/client/vercel.json).

1. Go to [vercel.com](https://vercel.com) and choose `New Project`.
2. Import the same GitHub monorepo.
3. Set `Root Directory` to `client`.
4. Let Vercel use the `Vite` framework preset.
5. Add this environment variable:

```text
VITE_API_BASE_URL=https://calcom-clone-api.onrender.com/api
```

6. Deploy and note the assigned URL, for example `https://calcom-clone.vercel.app`.

### 4. Post-Deployment Wiring

1. Go back to Render and open `Environment Variables`.
2. Update `CLIENT_ORIGIN` to your real Vercel frontend URL, for example `https://calcom-clone.vercel.app`.
3. Trigger a Render redeploy so the updated CORS origin is applied.
4. Open the Vercel app and verify the end-to-end flow by creating an event type and submitting a test booking.

### 5. Seed Data Verification

After Render deployment and seeding, verify the demo data:

1. Visit `https://calcom-clone-api.onrender.com/api/event-types`.
2. Confirm it returns 3 seeded event types:
   `quick-sync`, `30min-discovery`, and `60min-deep-dive`.
3. Visit `https://calcom-clone-api.onrender.com/api/bookings`.
4. Confirm it returns 5 bookings:
   2 upcoming and 3 past or cancelled.
5. If data is missing, reopen the Render Shell and run:

```bash
node prisma/seed.js
```

### 6. Free Tier Limitations

1. Render free tier spins down after 15 minutes of inactivity, so the first request after idle time can take about 30 seconds.
2. Demo mitigation: open the backend health endpoint before presenting the app to evaluators.
3. Supabase free tier can pause after 1 week of inactivity, so keep the project active during the evaluation period.
4. Vercel free tier is sufficient for this project and does not introduce special constraints for the assignment.

Use the helper script in [scripts/wake-server.sh](/C:/Users/mzntu/Downloads/calClone/scripts/wake-server.sh) to warm the backend before demos:

```bash
./scripts/wake-server.sh
```
