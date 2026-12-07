-- AI recommendations history and avatar storage.

create table public.recommendations (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles (id) on delete cascade,
  restaurant_id     uuid references public.restaurants (id) on delete set null,
  moods             text[] not null default '{}',
  budget            text not null,
  party_size        text not null,
  preferences       text[] not null default '{}',
  menu_item_ids     uuid[] not null default '{}',
  reasoning         text,
  created_at        timestamptz not null default now()
);

create index recommendations_user_created_idx on public.recommendations (user_id, created_at desc);

alter table public.recommendations enable row level security;

create policy "Users read own recommendations"
  on public.recommendations for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users delete own recommendations"
  on public.recommendations for delete to authenticated
  using (user_id = (select auth.uid()));

-- Inserted by the server after calling the AI model (rate limited there).
revoke insert, update on public.recommendations from anon, authenticated;

-- ── Avatars bucket: public read, users write only inside their own folder ──
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Users upload own avatar"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users update own avatar"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users delete own avatar"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
