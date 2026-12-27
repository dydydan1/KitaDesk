-- One row per checkout. Creators can read their own; only the server (secret key) writes,
-- because a row with paid_until is what says someone paid.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  plan text not null check (plan in ('creator', 'premium')),
  amount integer not null check (amount > 0), -- centavos
  payment_intent_id text not null unique,
  checkout_url text not null,
  paid_at timestamptz,
  paid_until timestamptz,
  created_at timestamptz not null default now()
);
create index on public.payments (user_id, created_at desc);

alter table public.payments enable row level security;
create policy "read own rows" on public.payments for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.payments from anon, authenticated;
grant select on public.payments to authenticated;
grant all on public.payments to service_role;

-- Safe to call twice: PayMongo can deliver an event more than once. Paying early for the same plan adds 30 days.
create function public.record_payment(intent text, paid_amount integer) returns void
language sql set search_path = '' as $$
  update public.payments p set
    paid_at = now(),
    paid_until = greatest(now(), coalesce(
      (select max(o.paid_until) from public.payments o where o.user_id = p.user_id and o.plan = p.plan), now()
    )) + interval '30 days'
  where p.payment_intent_id = intent and p.amount = paid_amount and p.paid_at is null
$$;
revoke execute on function public.record_payment(text, integer) from public, anon, authenticated;
grant execute on function public.record_payment(text, integer) to service_role;
