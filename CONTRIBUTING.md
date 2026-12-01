# Contributing

## Local setup

1. Install with `pnpm install`.
2. Copy `.env.example` to `.env.local` and configure the public Supabase values.
3. Follow [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) to apply the migration and configure Auth.
4. Run `pnpm dev`.

## Development conventions

- Keep changes focused and preserve the existing screens and feature flows.
- Route database operations through `src/services/` and use the shared client in `src/lib/supabase.ts`.
- Treat RLS as the data authorization boundary; never trust a client-supplied user ID.
- Keep server-only secrets in Edge Function secrets, never in `NEXT_PUBLIC_*` or `VITE_*` variables.
- Update the SQL migration and setup documentation together when changing persistent schema.

## Validation

Run `pnpm build`. For data-layer changes, also verify CRUD and RLS with separate authenticated Supabase accounts. Never test destructive data changes against production data.
