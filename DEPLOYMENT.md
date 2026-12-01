# Deployment

## Frontend

Deploy the Vite app to a static hosting provider:

- Build command: `pnpm build`
- Output directory: `dist`
- Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) in the hosting environment.
- Configure SPA fallback so routes and password-reset links return `index.html`.

Do not configure the Supabase service-role key or Stripe secret in the frontend host's public build variables.

## Supabase

1. Apply `supabase/migrations/20261201000000_study_planner.sql` with the Supabase CLI.
2. Configure Email/Password and Google providers, site URL, and allowed redirect URLs.
3. Deploy `stripe-checkout` and `stripe-webhook` Edge Functions and configure their server-only secrets per [SUPABASE_SETUP.md](./SUPABASE_SETUP.md).
4. Verify the migration is applied and RLS is enabled before opening the app to users.

## Data migration

Schema deployment does not copy existing records or authentication identities. Export the source data, map each source account to its verified Supabase Auth UUID, transform IDs/foreign keys as documented in the setup guide, and import before switching traffic. Keep the old source unchanged until record counts and per-user access have been verified.

## Verification

Run `pnpm build`, then exercise registration, login, session persistence, password reset, CRUD for study data, realtime room collaboration, AI history, and RLS isolation using two separate test accounts. Test subscription changes only with Stripe test-mode products and a configured webhook.
