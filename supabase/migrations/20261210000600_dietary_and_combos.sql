-- Phase 2: Allergy & dietary guardrails on profiles, plus AI combo mode on recommendations.

alter table public.profiles
  add column allergens text[] not null default '{}' check (cardinality(allergens) <= 15),
  add column dietary_tags text[] not null default '{}' check (cardinality(dietary_tags) <= 10);

-- profiles uses column-level UPDATE grants (see 20261206000200_profiles.sql).
grant update (allergens, dietary_tags) on public.profiles to authenticated;

alter table public.recommendations
  add column mode text not null default 'picks' check (mode in ('picks', 'combo'));

