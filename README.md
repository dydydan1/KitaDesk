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

Locally, emails such as password resets don't leave your computer. Read them at http://127.0.0.1:54324.

## Before real users

**Pending before deployment**

- [ ] Add the new tables and columns to the hosted Supabase database: `npx supabase db push --remote`.
- [ ] Set up email reminders: Resend account, verified domain and the variables under "Email reminders" below.

**Supabase project**

1. `npx supabase login`, `npx supabase link`, then `npx supabase db push --remote` to create the tables. Don't run
   `supabase config push`: `config.jsonc` holds local settings.
2. Authentication > URL Configuration: set **Site URL** to your live address, without a trailing slash. Email links use it.
3. Authentication > Emails: connect your own SMTP server. Supabase's built-in email is only for testing.
4. Authentication > Emails > Templates: paste `supabase/templates/confirmation.html` into **Confirm signup** and
   `supabase/templates/recovery.html` into **Reset password**. Password reset doesn't work with the default template.
5. Authentication > Sign In / Providers > Email: turn on **Confirm email** and set the minimum password length to 8.
6. Authentication > Rate Limits: raise the sign-in, verification and email limits. Logins reach Supabase from your
   server, so all users can share one per-IP limit.
7. Authentication > Sign In / Providers > Email: turn on **Secure password change**, and **Leaked password
   protection** if your plan has it.
8. **Don't turn on CAPTCHA** yet. The forms don't send a CAPTCHA answer, so nobody could sign up or log in.
9. Check that your plan includes backups, and turn on two-factor login for your Supabase, GitHub, hosting,
   email and PayMongo accounts.

**App hosting**

Set these where you host the app, then deploy.

- `NEXT_PUBLIC_SUPABASE_URL` (also needed at build time: the security headers allow photos from it)
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SUPPORT_EMAIL`, shown publicly on the Privacy and Terms pages
- `SUPABASE_SECRET_KEY`: **required.** Rate limiting uses it, and without it nobody can log in or sign up. It
  skips all database protections, so keep it server-only and never give it a `NEXT_PUBLIC_` name.

**Security notes**

- Login, sign-up, password reset, account deletion, photo upload and payments are rate limited in
  `lib/rate-limit.ts`. It trusts the `x-forwarded-for` header, which is safe on hosts such as Vercel that set it
  themselves. On your own server, make the proxy overwrite it.
- Someone can also call Supabase Auth directly, skipping these limits. Supabase's own limits cover that.
- Test payments are off on a live site unless `ALLOW_TEST_CHECKOUT=true`. Set it only while testing the webhook:
  anyone could mark a plan paid for free while it's on.

**People**

- Have `app/privacy` and `app/terms` reviewed by someone who knows the Philippine Data Privacy Act. They are plain
  drafts of what the app does, not legal advice.
- On the live site, sign up with a real email, confirm it, reset the password, then delete the account.

## PayMongo checkout (test mode)

Set `SUPABASE_SECRET_KEY` and `PAYMONGO_SECRET_KEY` (`sk_test_...`) in `.env.local` and restart. The billing page then
offers GCash and QR Ph payments on PayMongo's test pages. A deployed site also needs
`ALLOW_TEST_CHECKOUT=true`. Don't scan test-mode QR codes: PayMongo says they move real money.

**Webhook.** It needs a public HTTPS address, so localhost can't receive it (use "Check payment" there). Once deployed:

1. In PayMongo, in test mode, open Developers, then Webhooks, and add an endpoint.
2. URL: `https://YOUR-DOMAIN/api/paymongo/webhook`. Event: `payment.paid`.
3. Put its signing secret in `PAYMONGO_WEBHOOK_SECRET` where the app is hosted, and redeploy.

On a hosted Supabase, run `npx supabase db push --remote` for the payments table.

**Before real money:**

- Register the business with DTI or SEC and BIR; PayMongo gives live keys only to registered accounts.
- Accept `sk_live_` keys, show the QR Ph image and check the live signature (see the note in `lib/paymongo.ts`).
- Enforce the trial and plan limits, which nothing does today.
- Update the "payment isn't open" wording on the landing page and Terms.
- Don't leave test keys on the live site: anyone could mark a plan paid with a test payment.

## Email reminders

Off until these are set where you host: `RESEND_API_KEY`, `REMINDER_FROM`, `CRON_SECRET`, `SITE_URL` and
`SUPABASE_SECRET_KEY`.

1. Create a [Resend](https://resend.com) account and verify a domain you own there.
2. Set the variables and deploy. `vercel.json` runs the job daily at 8:00 AM Manila time. On another host, call
   `GET /api/cron/reminders` daily with the header `Authorization: Bearer YOUR_CRON_SECRET`.
3. Each creator turns reminders on in Settings.

## Plan limits

Enforced only while checkout is on: 14-day trial with everything, then Creator allows 10 active deals, Premium has no
limit and adds the printable rate card and its styles, the quote builder, payment requests, the renewal helper and
reports. Without a plan, existing deals stay editable but no new ones can be added.

## Checks

| Command | What it covers |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Code quality and types |
| `npm test` | Money, dates, alerts, filters and form validation |
| `npm run test:db` | Two real accounts against the local database: privacy, status rules, payments |
| `npm run build` | Production build |

## Where things are

- `lib/domain.ts`: statuses, allowed moves, payment and expiry rules, totals. The product name is `APP_NAME` here.
- `lib/schemas.ts`: validation for every form.
- `lib/actions/`: everything that writes data.
- `supabase/migrations/`: tables and row-level security. Nothing is readable without signing in.
