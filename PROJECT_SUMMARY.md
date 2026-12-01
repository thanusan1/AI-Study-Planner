# ZicZo AI Project Summary

ZicZo AI is a responsive React/TypeScript application for planning coursework and exams, managing tasks and subjects, tracking progress, focusing with Pomodoro timers, and generating AI study materials.

## Architecture

- **Frontend:** React, Vite, TypeScript, Tailwind CSS
- **Backend:** Supabase Auth, PostgreSQL, Row Level Security, Realtime, and Edge Functions
- **AI:** Existing provider integrations remain client-side and retain their current feature flows
- **Plan management:** Authenticated Supabase database functions activate Pro and Premium without payment

## Database

The schema migration includes the 16 existing data groups: subjects, topics, tasks, exams, progress logs, Pomodoro sessions, quiz history, notes history, roadmap history, tutor history, user plans, usage logs, billing history, study rooms, room messages, and room members.

Personal records are owner-scoped by RLS. Topic and task relationships are constrained to the owner's subjects. Shared room visibility and writes are limited by room visibility, creator ownership, and member identity.

## Setup

Follow [QUICKSTART.md](./QUICKSTART.md) to run locally and [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) to create the database, configure authentication, and deploy the AI function.

Existing records and accounts require an explicit export/import and identity-mapping operation; schema deployment alone does not migrate data.
