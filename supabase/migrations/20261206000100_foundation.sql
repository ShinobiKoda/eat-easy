-- Foundation: shared enums and helper functions used by every other migration.

create type public.app_role as enum ('customer', 'staff', 'admin');

create type public.order_status as enum (
  'pending_payment', -- created, waiting for Paystack confirmation
  'paid',            -- payment verified by webhook
  'preparing',       -- kitchen accepted
  'ready',           -- ready for pickup / dispatch
  'completed',       -- handed over
  'cancelled',
  'payment_failed'
);

create type public.coupon_kind as enum ('welcome', 'milestone', 'promo', 'free_item');

create type public.payment_status as enum ('pending', 'success', 'failed', 'refunded');

-- Keeps updated_at current on any table that has it.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Short, human-friendly random code, e.g. random_code(6) -> 'A1B2C3'.
create or replace function public.random_code(p_length int)
returns text
language sql
volatile
set search_path = ''
as $$
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, p_length));
$$;
