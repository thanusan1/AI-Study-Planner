# ZicZo AI

A responsive AI-powered learning workspace built with React, TypeScript, and Supabase. It includes task and subject planning, exam tracking, progress dashboards, Pomodoro sessions, AI study tools, collaborative study rooms, notifications, and billing.

## Requirements

- Node.js 18+
- pnpm
- A Supabase project

## Run locally

1. Install dependencies:

   ```sh
   pnpm install
   ```

2. Copy `.env.example` to `.env.local` and set the public Supabase URL and anon/publishable key.
3. Apply the database migration and configure Supabase Auth as described in [SUPABASE_SETUP.md](./SUPABASE_SETUP.md).
4. Start Vite:

   ```sh
   pnpm dev
   ```

The app runs at `http://localhost:5173`.

## Supabase and data protection

`src/lib/supabase.ts` is the shared client. Only the Supabase URL and anon/publishable key are used in browser code. Service-role credentials belong only in Supabase Edge Function secrets.

The SQL migration creates all 16 tables, relations, indexes, policies, plan RPCs, and real-time publication entries. RLS isolates personal records by the authenticated user; study-room data is shared according to room visibility and ownership.

Existing data is not copied by creating the schema. Export and map existing account IDs to Supabase Auth UUIDs before importing rows. Keep the source database intact until row counts, user mappings, and representative records are verified.

## Environment

See `.env.example` and [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for all frontend and Edge Function settings. No uploaded files or profile images are persisted by the current app, so it does not create a Storage bucket.

## Development

- `pnpm dev` — local development server
- `pnpm build` — production build
- `pnpm typecheck` — TypeScript check
- `pnpm preview` — preview the production build
- `pnpm supabase:migrate:up` — apply migrations using the Supabase CLI
