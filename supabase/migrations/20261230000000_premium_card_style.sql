alter table public.profiles add column rate_card_color text not null default 'ube'
  check (rate_card_color in ('ube', 'navy', 'forest', 'wine', 'charcoal'));
alter table public.profiles add column work_links text[] not null default '{}'
  check (cardinality(work_links) <= 3 and char_length(array_to_string(work_links, ' ')) <= 6100);
