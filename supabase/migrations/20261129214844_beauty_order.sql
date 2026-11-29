-- Replayable. Not applied yet.
-- Ordre choisi pour une même personne : coiffure puis maquillage, ou l'inverse.

alter table public.beauty_plans
  add column if not exists service_order text not null default 'hair_then_makeup';

alter table public.beauty_plans
  drop constraint if exists beauty_plans_order;

alter table public.beauty_plans
  add constraint beauty_plans_order
  check (service_order in ('hair_then_makeup', 'makeup_then_hair'));
