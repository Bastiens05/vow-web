-- Plafond mensuel de l'assistant. Idempotent. Non appliqué.
-- Le compteur est global, sans texte de question ni de réponse.

create table if not exists public.ai_monthly_budget (
  month_key text primary key,
  spent_cents integer not null default 0,
  constraint ai_monthly_budget_spent check (spent_cents >= 0)
);

alter table public.ai_monthly_budget enable row level security;
revoke all on public.ai_monthly_budget from public, anon, authenticated;

create or replace function public.consume_ai_budget(p_cents integer, p_limit_cents integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  key text := to_char(timezone('Europe/Paris', now()), 'YYYY-MM');
  spent integer;
begin
  if p_cents is null or p_cents < 1 then
    p_cents := 1;
  end if;
  if p_limit_cents is null or p_limit_cents < 1 then
    p_limit_cents := 1000;
  end if;
  insert into public.ai_monthly_budget (month_key, spent_cents)
  values (key, 0)
  on conflict (month_key) do nothing;
  select spent_cents into spent from public.ai_monthly_budget where month_key = key for update;
  if spent >= p_limit_cents then
    return -1;
  end if;
  update public.ai_monthly_budget
  set spent_cents = spent_cents + p_cents
  where month_key = key
  returning spent_cents into spent;
  return spent;
end;
$$;

revoke all on function public.consume_ai_budget(integer, integer) from public, anon;
grant execute on function public.consume_ai_budget(integer, integer) to authenticated;
