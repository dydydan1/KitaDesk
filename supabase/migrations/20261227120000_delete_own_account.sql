-- Lets a creator delete their own account without the app holding a service-role key.
-- Deleting the auth user cascades to the profile and everything under it.
create function public.delete_own_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid())
$$;

revoke execute on function public.delete_own_account() from public, anon, authenticated;
grant execute on function public.delete_own_account() to authenticated;
