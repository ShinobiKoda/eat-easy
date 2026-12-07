-- Atomic saved-address helpers.
-- SECURITY INVOKER so existing addresses RLS enforces ownership on every statement,
-- while running inside a single Postgres transaction to protect addresses_one_default_per_user.

create or replace function public.save_address(
  p_id uuid default null,
  p_label text default 'Home',
  p_line text default '',
  p_is_default boolean default false
)
returns public.addresses
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_label text := trim(coalesce(p_label, ''));
  v_line text := trim(regexp_replace(coalesce(p_line, ''), '\s+', ' ', 'g'));
  v_count int;
  v_existing public.addresses;
  v_make_default boolean;
  v_result public.addresses;
begin
  if v_uid is null then
    raise exception 'You need to be signed in' using errcode = '42501';
  end if;

  if char_length(v_label) < 1 or char_length(v_label) > 40 then
    raise exception 'Label must be between 1 and 40 characters' using errcode = 'P0001';
  end if;

  if char_length(v_line) < 3 or char_length(v_line) > 240 then
    raise exception 'Address must be between 3 and 240 characters' using errcode = 'P0001';
  end if;

  -- Lock the user's address rows to serialize concurrent default changes.
  perform 1 from public.addresses where user_id = v_uid for update;

  if p_id is null then
    select count(*)::int into v_count from public.addresses where user_id = v_uid;
    if v_count >= 10 then
      raise exception 'You can save up to 10 addresses' using errcode = 'P0001';
    end if;

    v_make_default := coalesce(p_is_default, false) or v_count = 0;
    if v_make_default then
      update public.addresses set is_default = false
      where user_id = v_uid and is_default;
    end if;

    insert into public.addresses (user_id, label, line, is_default)
    values (v_uid, v_label, v_line, v_make_default)
    returning * into v_result;

    return v_result;
  end if;

  select * into v_existing
  from public.addresses
  where id = p_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'Address not found' using errcode = 'P0001';
  end if;

  v_make_default := coalesce(p_is_default, false);

  if v_make_default then
    update public.addresses set is_default = false
    where user_id = v_uid and is_default and id <> p_id;
  elsif v_existing.is_default then
    select count(*)::int into v_count from public.addresses where user_id = v_uid and id <> p_id;
    if v_count = 0 then
      -- Only address must remain default so the user always has one.
      v_make_default := true;
    else
      -- Clear first to respect the unique default index, then promote the most recent other address.
      update public.addresses set is_default = false where id = p_id and user_id = v_uid;
      update public.addresses set is_default = true
      where id = (
        select id from public.addresses
        where user_id = v_uid and id <> p_id
        order by updated_at desc, created_at desc
        limit 1
      );
    end if;
  end if;

  update public.addresses
  set label = v_label,
      line = v_line,
      is_default = v_make_default
  where id = p_id and user_id = v_uid
  returning * into v_result;

  return v_result;
end;
$$;

revoke execute on function public.save_address(uuid, text, text, boolean) from public, anon;
grant execute on function public.save_address(uuid, text, text, boolean) to authenticated;

create or replace function public.set_default_address(p_address_id uuid)
returns public.addresses
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_result public.addresses;
begin
  if v_uid is null then
    raise exception 'You need to be signed in' using errcode = '42501';
  end if;

  perform 1 from public.addresses where user_id = v_uid for update;

  if not exists (select 1 from public.addresses where id = p_address_id and user_id = v_uid) then
    raise exception 'Address not found' using errcode = 'P0001';
  end if;

  update public.addresses set is_default = false
  where user_id = v_uid and is_default and id <> p_address_id;

  update public.addresses set is_default = true
  where id = p_address_id and user_id = v_uid
  returning * into v_result;

  return v_result;
end;
$$;

revoke execute on function public.set_default_address(uuid) from public, anon;
grant execute on function public.set_default_address(uuid) to authenticated;

create or replace function public.delete_address(p_address_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_was_default boolean;
begin
  if v_uid is null then
    raise exception 'You need to be signed in' using errcode = '42501';
  end if;

  perform 1 from public.addresses where user_id = v_uid for update;

  delete from public.addresses
  where id = p_address_id and user_id = v_uid
  returning is_default into v_was_default;

  if not found then
    raise exception 'Address not found' using errcode = 'P0001';
  end if;

  if v_was_default then
    update public.addresses set is_default = true
    where id = (
      select id from public.addresses
      where user_id = v_uid
      order by updated_at desc, created_at desc
      limit 1
    );
  end if;
end;
$$;

revoke execute on function public.delete_address(uuid) from public, anon;
grant execute on function public.delete_address(uuid) to authenticated;

