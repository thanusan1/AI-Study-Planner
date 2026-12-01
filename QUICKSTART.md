# Quick Start

## 1. Install

```sh
pnpm install
```

## 2. Configure Supabase

Create a Supabase project, copy `.env.example` to `.env.local`, and set:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

Apply the SQL migration and enable Email and Google providers as described in [SUPABASE_SETUP.md](./SUPABASE_SETUP.md). Add your local and production app URLs to Supabase Auth redirect URLs.

## 3. Start the app

```sh
pnpm dev
```

Open `http://localhost:5173`.

The application does not include demo accounts or seed records. Create an account through the app and add your own study data. AI features also require the provider keys listed in `.env.example`.
