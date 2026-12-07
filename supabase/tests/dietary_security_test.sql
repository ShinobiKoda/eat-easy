-- Run in CI / local Supabase: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(6);

-- ── Fixtures ────────────────────────────────────────────────────────────────
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('77777777-7777-7777-7777-777777777777', 'alice-diet@test.dev', '{"full_name":"Alice Diet"}', 'authenticated', 'authenticated'),
  ('88888888-8888-8888-8888-888888888888', 'bob-diet@test.dev',   '{"full_name":"Bob Diet"}',   'authenticated', 'authenticated');

-- ── Alice sets her allergens & dietary tags ─────────────────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}';

update public.profiles
set allergens = array['peanuts', 'dairy'],
    dietary_tags = array['halal']
where id = '77777777-7777-7777-7777-777777777777';

select is(
  (select allergens from public.profiles where id = '77777777-7777-7777-7777-777777777777'),
  array['peanuts', 'dairy']::text[],
  'alice can update her own allergens'
);

select is(
  (select dietary_tags from public.profiles where id = '77777777-7777-7777-7777-777777777777'),
  array['halal']::text[],
  'alice can update her own dietary_tags'
);

select throws_ok(
  $$ update public.profiles
     set allergens = array['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16']
     where id = '77777777-7777-7777-7777-777777777777' $$,
  '23514',
  null,
  'check constraint caps allergens at 15'
);

select throws_ok(
  $$ update public.profiles
     set dietary_tags = array['1','2','3','4','5','6','7','8','9','10','11']
     where id = '77777777-7777-7777-7777-777777777777' $$,
  '23514',
  null,
  'check constraint caps dietary_tags at 10'
);

-- ── Bob cannot read or overwrite Alice's dietary profile ────────────────────
set local request.jwt.claims = '{"sub":"88888888-8888-8888-8888-888888888888","role":"authenticated"}';

select is(
  (select count(*)::int from public.profiles where id = '77777777-7777-7777-7777-777777777777'),
  0,
  'bob cannot read alice dietary preferences'
);

update public.profiles
set allergens = array['shellfish']
where id = '77777777-7777-7777-7777-777777777777';

set local request.jwt.claims = '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}';

select is(
  (select allergens from public.profiles where id = '77777777-7777-7777-7777-777777777777'),
  array['peanuts', 'dairy']::text[],
  'bob cannot overwrite alice dietary preferences'
);

select * from finish();
rollback;

