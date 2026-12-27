create type public.currency as enum ('PHP', 'USD');
create type public.deal_status as enum
  ('inquiry', 'negotiating', 'confirmed', 'creating', 'posted', 'awaiting_payment', 'paid', 'archived');
create type public.payment_channel as enum
  ('gcash', 'maya', 'bank_transfer', 'paypal', 'cash', 'other');
create type public.content_type as enum
  ('tiktok_video', 'instagram_reel', 'instagram_story', 'instagram_feed_post', 'youtube_video',
   'facebook_post', 'ugc_video', 'livestream', 'other');
create type public.deliverable_status as enum
  ('not_started', 'in_progress', 'submitted_for_review', 'revision_requested', 'approved', 'posted', 'cancelled');
create type public.rights_type as enum ('none', 'organic_post_only', 'paid_usage');

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  display_name text not null check (display_name <> ''),
  handle text,
  default_currency public.currency not null default 'PHP',
  timezone text not null default 'Asia/Manila',
  primary_platforms text[] not null default '{}'
    check (primary_platforms <@ array['tiktok', 'instagram', 'youtube', 'facebook', 'other']),
  -- Rate card content. Everything below is public once published, and only through get_public_rate_card().
  rate_card_slug text unique check (rate_card_slug ~ '^[a-z0-9](-?[a-z0-9]){2,39}$'),
  rate_card_is_published boolean not null default false,
  headline text,
  bio text,
  photo_url text check (photo_url ~* '^https?://'),
  social_accounts jsonb not null default '[]' check (jsonb_typeof(social_accounts) = 'array'),
  rate_card_notes text,
  contact_email text,
  contact_url text check (contact_url ~* '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not rate_card_is_published or rate_card_slug is not null)
);

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  brand_name text not null check (brand_name <> ''),
  campaign_title text not null check (campaign_title <> ''),
  status public.deal_status not null default 'inquiry',
  archive_reason text check (archive_reason in ('lost', 'cancelled', 'declined', 'historical')),
  brand_contact_name text,
  brand_contact_email text,
  campaign_description text,
  platforms text[] not null default '{}'
    check (platforms <@ array['tiktok', 'instagram', 'youtube', 'facebook', 'other']),
  campaign_start_date date,
  campaign_end_date date,
  brief_url text check (brief_url ~* '^https?://'),
  notes text,
  gross_fee numeric(12, 2) check (gross_fee >= 0),
  currency public.currency not null default 'PHP',
  invoice_number text,
  invoice_date date,
  payment_due_date date,
  payment_channel public.payment_channel,
  withholding_tax numeric(12, 2) not null default 0 check (withholding_tax >= 0),
  net_received numeric(12, 2) check (net_received >= 0),
  -- A calendar date the creator types in, so it is a date: a timestamp would shift months across timezones.
  paid_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check ((status = 'archived') = (archive_reason is not null)),
  check (status <> 'paid' or (paid_at is not null and net_received is not null)),
  check (campaign_end_date >= campaign_start_date)
);
create index on public.deals (user_id);

-- The (deal_id, user_id) foreign keys stop anyone attaching rows to another creator's deal.
create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  deal_id uuid not null,
  content_type public.content_type not null,
  description text,
  platform text check (platform in ('tiktok', 'instagram', 'youtube', 'facebook', 'other')),
  due_date date,
  post_date date,
  draft_url text check (draft_url ~* '^https?://'),
  live_url text check (live_url ~* '^https?://'),
  status public.deliverable_status not null default 'not_started',
  revision_count integer not null default 0 check (revision_count >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (deal_id, user_id) references public.deals (id, user_id) on delete cascade
);
create index on public.deliverables (deal_id);
create index on public.deliverables (user_id);

create table public.rights_terms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  deal_id uuid not null,
  rights_type public.rights_type not null default 'none',
  paid_usage_platforms text[] not null default '{}'
    check (paid_usage_platforms <@ array['meta', 'tiktok', 'youtube', 'other']),
  rights_start_date date,
  rights_end_date date,
  exclusivity_category text,
  exclusivity_end_date date,
  renewal_fee numeric(12, 2) check (renewal_fee >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (deal_id, user_id) references public.deals (id, user_id) on delete cascade,
  -- One row per deal. It covers the whole foreign key so the API returns an object, not a list.
  unique (deal_id, user_id),
  check (rights_end_date >= rights_start_date)
);
create index on public.rights_terms (user_id);

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  deal_id uuid not null,
  event_type text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  foreign key (deal_id, user_id) references public.deals (id, user_id) on delete cascade
);
create index on public.activity_events (deal_id, created_at desc);
create index on public.activity_events (user_id);

create table public.rate_card_services (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (name <> ''),
  content_type public.content_type not null,
  description text,
  starting_price numeric(12, 2) check (starting_price >= 0),
  currency public.currency not null default 'PHP',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.rate_card_services (user_id);

-- Triggers -------------------------------------------------------------------

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.deals
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.deliverables
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.rights_terms
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.rate_card_services
  for each row execute function public.set_updated_at();

-- Mirrors TRANSITIONS in lib/domain.ts; tests/database.test.ts checks that they agree.
create function public.check_deal_transition() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status <> old.status and (old.status::text, new.status::text) not in (
    ('inquiry', 'negotiating'), ('inquiry', 'archived'),
    ('negotiating', 'confirmed'), ('negotiating', 'archived'),
    ('confirmed', 'creating'), ('confirmed', 'archived'),
    ('creating', 'posted'), ('creating', 'archived'),
    ('posted', 'awaiting_payment'), ('posted', 'paid'),
    ('awaiting_payment', 'paid'), ('awaiting_payment', 'archived'),
    ('paid', 'archived')
  ) then
    raise exception 'deal cannot move from % to %', old.status, new.status using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger check_deal_transition before update on public.deals
  for each row execute function public.check_deal_transition();

-- Security definer because users may read activity but not write it.
create function public.log_deal_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.activity_events (user_id, deal_id, event_type, metadata)
    values (new.user_id, new.id, 'deal_created', jsonb_build_object('status', new.status));
  elsif new.status <> old.status then
    insert into public.activity_events (user_id, deal_id, event_type, metadata)
    values (new.user_id, new.id, 'status_changed', jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  if new.paid_at is not null and new.net_received is not null
     and (tg_op = 'INSERT' or old.paid_at is null or old.net_received is null) then
    insert into public.activity_events (user_id, deal_id, event_type, metadata)
    values (new.user_id, new.id, 'payment_received',
            jsonb_build_object('net_received', new.net_received, 'currency', new.currency));
  end if;
  return null;
end $$;
create trigger log_deal_activity after insert or update on public.deals
  for each row execute function public.log_deal_activity();

-- Access ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.deals enable row level security;
alter table public.deliverables enable row level security;
alter table public.rights_terms enable row level security;
alter table public.activity_events enable row level security;
alter table public.rate_card_services enable row level security;

create policy "own rows" on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.deals for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.deliverables for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.rights_terms for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.rate_card_services for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "read own rows" on public.activity_events for select to authenticated
  using ((select auth.uid()) = user_id);

-- Anonymous visitors get no table access at all.
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on
  public.profiles, public.deals, public.deliverables, public.rights_terms, public.rate_card_services
  to authenticated;
grant select on public.activity_events to authenticated;

-- The only public read path: a fixed list of fields from a published card.
create function public.get_public_rate_card(slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'display_name', p.display_name,
    'headline', p.headline,
    'bio', p.bio,
    'photo_url', p.photo_url,
    'social_accounts', p.social_accounts,
    'rate_card_notes', p.rate_card_notes,
    'contact_email', p.contact_email,
    'contact_url', p.contact_url,
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', s.name,
        'content_type', s.content_type,
        'description', s.description,
        'starting_price', s.starting_price,
        'currency', s.currency
      ) order by s.sort_order, s.created_at)
      from public.rate_card_services s
      where s.user_id = p.user_id and s.is_visible
    ), '[]'::jsonb)
  )
  from public.profiles p
  where p.rate_card_slug = slug and p.rate_card_is_published
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.get_public_rate_card(text) to anon, authenticated;

-- Rate card photos: publicly readable files, writable only inside the owner's folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

create policy "own avatar" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
