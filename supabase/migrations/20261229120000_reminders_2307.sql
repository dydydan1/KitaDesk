alter table public.deals add column form_2307_received boolean not null default false;
alter table public.profiles add column email_reminders boolean not null default false;
alter table public.profiles add column last_reminded_on date; -- stops a second run emailing twice

-- The free trial is counted from here, so a creator must not be able to move it.
create function public.keep_created_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.created_at := case when tg_op = 'INSERT' then now() else old.created_at end;
  return new;
end $$;
revoke execute on function public.keep_created_at() from public, anon, authenticated;
create trigger keep_created_at before insert or update on public.profiles
  for each row execute function public.keep_created_at();
