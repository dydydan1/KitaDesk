# KitaDesk

The business workspace for Filipino creators: track brand deals from inquiry to payment, including usage-rights expiry.
Built with Next.js (App Router), TypeScript, Tailwind CSS, Supabase and Zod.

KitaDesk is a personal tracker. It is not accounting, tax or official invoicing software.

## Run it locally

You need Node 22.18+ and Docker Desktop (running).

1. `npm install`
2. `npm run db:start` starts a local Supabase and applies `supabase/migrations`.
3. Copy `.env.example` to `.env.local` and paste in the `PUBLISHABLE_KEY` that step 2 printed.
4. `npm run dev`, then open http://localhost:3000 and create an account. Any email works locally.
5. On the empty dashboard, choose **Fill with sample deals** to see every screen with data.

`npm run db:stop` stops the database and keeps its data. `npx supabase db reset` wipes it.

## Use a hosted Supabase project

1. `npx supabase login`, `npx supabase link`, then `npx supabase db push`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` where you host the app.
3. In Authentication > URL Configuration, set the site URL and add `https://your-domain/auth/callback` as a redirect URL.
4. Before real users sign up, connect your own SMTP server. Supabase's built-in email is only for testing.

The app never needs the secret (service-role) key.

## Checks

| Command | What it covers |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Code quality and types |
| `npm test` | Money, dates, alerts, filters and form validation |
| `npm run test:db` | Two real accounts against the local database: privacy, status rules, public rate card |
| `npm run build` | Production build |

## Where things are

- `lib/domain.ts`: statuses, allowed moves, payment and expiry rules, totals. The product name is `APP_NAME` here.
- `lib/schemas.ts`: validation for every form.
- `lib/actions/`: everything that writes data.
- `supabase/migrations/`: tables, row-level security, and `get_public_rate_card`, the only public read.
