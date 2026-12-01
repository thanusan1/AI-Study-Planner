# Supabase Setup

## Configure the app

Create a Supabase project and copy `.env.example` to `.env.local`. Set the project URL and public anon/publishable key. These public values are safe for browser use; never expose a service-role key or Stripe secret.

Install the Supabase CLI, authenticate, and link this directory to the project before applying the migration:

```sh
supabase login
supabase link --project-ref <project-ref>
pnpm supabase:migrate:up
```

Alternatively, run the migration files in the Supabase SQL Editor in timestamp order:

1. `supabase/migrations/20261201000000_study_planner.sql`
2. `supabase/migrations/20261201150000_ai_request_limits.sql`
3. `supabase/migrations/20261201163846_remove_ai_request_limits.sql`
4. `supabase/migrations/20261201172500_activate_premium_without_payment.sql`

The schema retains the 16 declared data groups and their application fields, adds text primary keys and relational constraints, indexes common ownership/date lookups, and enables RLS on every table. RLS grants personal data access only to the authenticated owner. Public rooms are shared; private rooms require a unique invitation token, and membership is granted through a database function before private data becomes visible. The migration also defines database-side plan/credit procedures and realtime publication for room tables.

The Billing page activates Premium without payment. Apply the latest migration before using this action; the database function only updates the authenticated user's own plan.

## Authentication

In **Authentication → Providers**, enable Email. Google OAuth sign-in is not used by the app; disable the Google provider if it was previously enabled. Set the site URL and allowed redirect URLs to include local development (`http://localhost:5173/`) and the deployed app URL. When email confirmation is enabled, registration requires the user to confirm the link before password login. If no confirmation email arrives, configure custom SMTP in the Supabase project's Auth settings; Supabase's default email service is restricted and rate-limited. For local development only, you can disable email confirmation to allow immediate registration and login.

The app uses Supabase's persistent browser session. Password reset links return to `/?flow=reset-password`; add that URL to the allowed redirect list.

## Edge Functions and billing

Deploy the functions:

```sh
supabase functions deploy stripe-checkout
supabase functions deploy stripe-cancel
supabase functions deploy stripe-webhook
```

Supabase automatically provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. Do not try to add these reserved `SUPABASE_*` names as custom secrets. Set the app URL and Stripe-specific values:

```text
APP_URL
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRO_MONTHLY_PRICE_ID
STRIPE_PRO_YEARLY_PRICE_ID
STRIPE_PREMIUM_MONTHLY_PRICE_ID
STRIPE_PREMIUM_YEARLY_PRICE_ID
```

Configure a Stripe webhook for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `customer.subscription.deleted` at the deployed `stripe-webhook` function URL. Checkout and cancellation functions validate the user's Supabase session; the webhook verifies Stripe signatures and uses the service-role key only server-side. The free-plan action cancels an active Stripe subscription immediately before downgrading the account.

## Storage and AI

The AI quiz, notes, roadmap, tutor, and document tools call the authenticated `ai-generate` Edge Function. Gemini is the primary provider and OpenRouter is the configured fallback. Provider credentials remain server-side; do not put them in `.env`, a `VITE_*` variable, or frontend code. If Gemini/OpenRouter keys were previously used as `VITE_*` values, rotate them because earlier builds could have exposed them to browsers.

Deploy the function:

```sh
pnpm supabase:migrate:up
supabase functions deploy ai-generate
```

In the Supabase Dashboard, open **Edge Functions → Secrets** and add the provider secrets below. Alternatively, use the CLI commands. Do not add provider keys to the project-root `.env`, Vercel environment variables, or any `VITE_*` variable.

```sh
supabase secrets set GEMINI_API_KEY="your-gemini-api-key" GEMINI_MODEL="gemini-3.5-flash-lite"
supabase secrets set OPENROUTER_API_KEY="your-openrouter-api-key" OPENROUTER_FALLBACK_MODEL="your-openrouter-model"
```

The Gemini model secret is named `GEMINI_MODEL` (not `GEMINI_PRIMARY_MODEL`). The OpenRouter key and model are optional if you do not want fallback; if you set the key, also set its model. Confirm the model IDs are enabled for your provider accounts. For local Edge Function development, put the values in `supabase/functions/.env` (ignored by this repo's `.gitignore`) and run `supabase functions serve ai-generate --env-file supabase/functions/.env`; the project-root `.env` is not automatically loaded by the Edge Function runtime.

The function defaults to one retry, a 30-second request timeout, and an 8,000-character prompt limit. These can be overridden with `AI_MAX_RETRIES`, `AI_REQUEST_TIMEOUT_MS`, and `AI_MAX_MESSAGE_LENGTH` Edge Function secrets. There is no application-level per-user AI request rate limit. The fallback handles text, images, PDFs, and plain-text attachments; no provider credentials are sent to the browser. The Edge Function does not save prompts or results; existing app history tables and UI writes remain in use.

The document hub processes user-selected files without persisting uploads; the app has no profile-image upload flow. Therefore no Storage bucket is created by this migration. Create a private bucket with per-user path policies before adding persisted uploads.

The browser `.env.example` contains only public Supabase configuration. Configure AI provider keys as Edge Function secrets as described below.

## Existing data and account migration

The migration creates schema only; it does not copy records or convert account credentials. Authentication IDs differ between the source provider and Supabase Auth. Before switching traffic:

1. Export every source collection and record counts without deleting or modifying the source.
2. Create/confirm corresponding Supabase Auth users and produce an explicit source-user-ID → Supabase UUID mapping.
3. Transform IDs and relationships using the table mapping below; import parents before children.
4. Verify source and target row counts, ownership, and representative records using separate users.
5. Keep the source intact until validation and rollback windows are complete.

| Existing collection | Supabase table |
| --- | --- |
| subjects | `subjects` |
| topics | `topics` |
| tasks | `tasks` |
| exams | `exams` |
| progressLogs | `progressLogs` |
| pomodoroSessions | `pomodoroSessions` |
| quizhistory | `quizhistory` |
| notesHistory | `notesHistory` |
| roadmapHistory | `roadmapHistory` |
| tutorHistory | `tutorHistory` |
| userPlans | `userPlans` |
| usageLogs | `usageLogs` |
| billingHistory | `billingHistory` |
| studyRooms | `studyRooms` |
| studyRoomMessages | `studyRoomMessages` |
| studyRoomMembers | `studyRoomMembers` |

This repository does not include a live export or user-identity mapping file. Do not import owner IDs until the mapping has been verified.
