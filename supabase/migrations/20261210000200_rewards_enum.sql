-- Separate migration so Postgres commits the new enum value before functions or tests reference it.
alter type public.coupon_kind add value if not exists 'points';

