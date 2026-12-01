# Supabase Setup

## Configure the app

Create a Supabase project and copy `.env.example` to `.env.local`. Set the project URL and public anon/publishable key. These public values are safe for browser use; never expose a service-role key or Stripe secret.

Install the Supabase CLI, authenticate, and link this directory to the project before applying the migration:

```sh
supabase login
supabase link --project-ref <project-ref>
pnpm supabase:migrate:up
```

Alternatively, run the migration file in the Supabase SQL Editor:

`supabase/migrations/20261201000000_study_planner.sql`

The schema retains the 16 declared data groups and their application fields, adds text primary keys and relational constraints, indexes common ownership/date lookups, and enables RLS on every table. RLS grants personal data access only to the authenticated owner. Public rooms are shared; private rooms require a unique invitation token, and membership is granted through a database function before private data becomes visible. The migration also defines database-side plan/credit procedures and realtime publication for room tables.

## Authentication

In **Authentication → Providers**, enable Email and Google as needed. Set the site URL and allowed redirect URLs to include local development (`http://localhost:5173/`) and the deployed app URL. When email confirmation is enabled, registration requires the user to confirm the link before password login. If no confirmation email arrives, configure custom SMTP in the Supabase project's Auth settings; Supabase's default email service is restricted and rate-limited. For local development only, you can disable email confirmation to allow immediate registration and login.

The app uses Supabase's persistent browser session. Password reset links return to `/?flow=reset-password`; add that URL to the allowed redirect list.

## Edge Functions and billing

Deploy the functions:

```sh
supabase functions deploy stripe-checkout
supabase functions deploy stripe-cancel
supabase functions deploy stripe-webhook
```

Set these server-side function secrets:

```text
APP_URL
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRO_MONTHLY_PRICE_ID
STRIPE_PRO_YEARLY_PRICE_ID
STRIPE_PREMIUM_MONTHLY_PRICE_ID
STRIPE_PREMIUM_YEARLY_PRICE_ID
```

Configure a Stripe webhook for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `customer.subscription.deleted` at the deployed `stripe-webhook` function URL. Checkout and cancellation functions validate the user's Supabase session; the webhook verifies Stripe signatures and uses the service-role key only server-side. The free-plan action cancels an active Stripe subscription immediately before downgrading the account.

## Storage and AI

The current document hub processes user-selected files in the browser and does not persist uploads; the app has no profile-image upload flow. Therefore no Storage bucket is created by this migration. Create a private bucket with per-user path policies before adding persisted uploads.

Existing AI-provider variables remain separate from Supabase. See `.env.example`; do not commit real keys.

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
