-- Remises de ligne en euros et remise globale du devis.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

alter table public.quote_lines add column if not exists discount_cents integer not null default 0;
alter table public.quote_lines drop constraint if exists quote_lines_discount_cents;
alter table public.quote_lines
  add constraint quote_lines_discount_cents check (discount_cents >= 0);

alter table public.quote_template_lines add column if not exists discount_cents integer not null default 0;
alter table public.quote_template_lines drop constraint if exists quote_template_lines_discount_cents;
alter table public.quote_template_lines
  add constraint quote_template_lines_discount_cents check (discount_cents >= 0);

alter table public.quotes add column if not exists discount_kind text not null default 'percent';
alter table public.quotes add column if not exists discount_value integer not null default 0;
alter table public.quotes drop constraint if exists quotes_discount_kind;
alter table public.quotes
  add constraint quotes_discount_kind check (discount_kind in ('percent', 'amount'));
alter table public.quotes drop constraint if exists quotes_discount_value;
alter table public.quotes
  add constraint quotes_discount_value check (discount_value >= 0);

alter table public.quote_templates add column if not exists discount_kind text not null default 'percent';
alter table public.quote_templates add column if not exists discount_value integer not null default 0;
alter table public.quote_templates drop constraint if exists quote_templates_discount_kind;
alter table public.quote_templates
  add constraint quote_templates_discount_kind check (discount_kind in ('percent', 'amount'));

create or replace function public.quote_line_net_cents(
  p_quantity numeric,
  p_unit integer,
  p_discount_percent numeric,
  p_discount_cents integer
)
returns integer
language sql
immutable
as $$
  select greatest(
    0,
    greatest(0, round(p_quantity * p_unit))
    - least(
        greatest(0, round(p_quantity * p_unit)),
        round(greatest(0, round(p_quantity * p_unit)) * (least(100, greatest(0, coalesce(p_discount_percent, 0))) / 100.0))
        + greatest(0, coalesce(p_discount_cents, 0))
      )
  )::integer;
$$;

create or replace function public.respond_to_quote_with_options(
  p_id uuid,
  p_accept boolean,
  p_reason text,
  p_selected uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  rec public.quotes%rowtype;
  after_lines integer := 0;
  global_off integer := 0;
  total integer := 0;
begin
  if uid is null then
    raise exception 'Authentification requise';
  end if;
  select * into rec from public.quotes where id = p_id;
  if rec.id is null then
    raise exception 'Devis introuvable';
  end if;
  if not public.is_wedding_couple(rec.wedding_id) then
    raise exception 'Réservé aux mariés';
  end if;
  if rec.status <> 'sent' then
    raise exception 'Ce devis n''attend plus de réponse';
  end if;

  if p_accept then
    update public.quote_lines
      set selected = case
        when optional or kind = 'option' then id = any (coalesce(p_selected, '{}'::uuid[]))
        else true
      end
      where quote_id = rec.id;

    select coalesce(sum(
      public.quote_line_net_cents(quantity, unit_price_cents, discount_percent, discount_cents)
    ), 0)::integer
      into after_lines
    from public.quote_lines
    where quote_id = rec.id and selected;

    if rec.discount_kind = 'amount' then
      global_off := least(after_lines, greatest(0, rec.discount_value));
    else
      global_off := round(after_lines * (least(100, greatest(0, rec.discount_value)) / 100.0));
    end if;
    total := greatest(0, after_lines - global_off);
    if total > 0 or after_lines = 0 then
      update public.quotes set amount_cents = total where id = rec.id;
    end if;
  end if;

  perform public.respond_to_quote(p_id, p_accept, p_reason);
end;
$$;

revoke all on function public.quote_line_net_cents(numeric, integer, numeric, integer) from public, anon;
grant execute on function public.quote_line_net_cents(numeric, integer, numeric, integer) to authenticated;
revoke all on function public.respond_to_quote_with_options(uuid, boolean, text, uuid[]) from public, anon;
grant execute on function public.respond_to_quote_with_options(uuid, boolean, text, uuid[]) to authenticated;
