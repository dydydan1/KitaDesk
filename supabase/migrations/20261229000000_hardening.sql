-- Rate limiting. Counted in the database because hosted servers don't share memory.
create table public.rate_limits (
  key text primary key, -- a hash, so no email or IP address is stored
  hits integer not null,
  resets_at timestamptz not null
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;
grant all on public.rate_limits to service_role;

-- Counts one attempt; true while it is within the limit. Only the server may call it,
-- otherwise anyone could use up someone else's attempts.
create function public.hit_rate_limit(bucket text, max_hits integer, window_seconds integer) returns boolean
language sql set search_path = '' as $$
  delete from public.rate_limits where resets_at < now() - interval '1 day';
  insert into public.rate_limits as r values (bucket, 1, now() + make_interval(secs => window_seconds))
  on conflict (key) do update set
    hits = case when r.resets_at <= now() then 1 else r.hits + 1 end,
    resets_at = case when r.resets_at <= now() then excluded.resets_at else r.resets_at end
  returning hits <= max_hits
$$;
revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

-- The app validates forms, but a signed-in user can also call the database API directly.
-- These stop that from filling the database.
alter table public.profiles add constraint row_size check (length(profiles::text) <= 60000);
alter table public.deals add constraint row_size check (length(deals::text) <= 60000);
alter table public.deliverables add constraint row_size check (length(deliverables::text) <= 30000);
alter table public.rights_terms add constraint row_size check (length(rights_terms::text) <= 30000);
alter table public.rate_card_services add constraint row_size check (length(rate_card_services::text) <= 10000);

create function public.limit_rows() returns trigger
language plpgsql set search_path = '' as $$
declare total integer;
begin
  execute format('select count(*) from %I.%I where user_id = $1', tg_table_schema, tg_table_name)
    into total using new.user_id;
  if total >= tg_argv[0]::integer then
    raise exception 'row limit reached' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke execute on function public.limit_rows() from public, anon, authenticated;
create trigger limit_rows before insert on public.deals for each row execute function public.limit_rows(1000);
create trigger limit_rows before insert on public.deliverables for each row execute function public.limit_rows(5000);
create trigger limit_rows before insert on public.rate_card_services for each row execute function public.limit_rows(50);

-- One photo per creator, not a folder of any number of files.
drop policy "own avatar" on storage.objects;
create policy "own avatar" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/photo')
  with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '/photo');
