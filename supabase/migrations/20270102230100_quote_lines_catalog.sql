-- Devis à plusieurs lignes, catalogue, modèles, acompte et échéancier.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

alter table public.quotes add column if not exists valid_until date;
alter table public.quotes add column if not exists notes text not null default '';
alter table public.quotes add column if not exists legal_mentions text not null default '';
alter table public.quotes add column if not exists deposit_kind text not null default 'percent';
alter table public.quotes add column if not exists deposit_value integer not null default 30;
alter table public.quotes add column if not exists vat_exempt boolean not null default true;
alter table public.quotes add column if not exists vat_rate integer not null default 0;
alter table public.quotes add column if not exists source_quote_id uuid references public.quotes (id) on delete set null;
alter table public.quotes add column if not exists template_id uuid;

alter table public.quotes drop constraint if exists quotes_deposit_kind;
alter table public.quotes
  add constraint quotes_deposit_kind check (deposit_kind in ('percent', 'amount'));
alter table public.quotes drop constraint if exists quotes_deposit_value;
alter table public.quotes
  add constraint quotes_deposit_value check (deposit_value >= 0);
alter table public.quotes drop constraint if exists quotes_vat_rate;
alter table public.quotes
  add constraint quotes_vat_rate check (vat_rate in (0, 10, 20));
alter table public.quotes drop constraint if exists quotes_notes_len;
alter table public.quotes
  add constraint quotes_notes_len check (char_length(notes) <= 2000);
alter table public.quotes drop constraint if exists quotes_legal_len;
alter table public.quotes
  add constraint quotes_legal_len check (char_length(legal_mentions) <= 4000);

create table if not exists public.quote_catalog_items (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  unit_price_cents integer not null default 0,
  default_quantity numeric(10, 2) not null default 1,
  kind text not null default 'service',
  created_at timestamptz not null default now(),
  constraint quote_catalog_title check (char_length(btrim(title)) between 2 and 160),
  constraint quote_catalog_description check (char_length(description) <= 2000),
  constraint quote_catalog_price check (unit_price_cents >= 0),
  constraint quote_catalog_qty check (default_quantity > 0),
  constraint quote_catalog_kind check (kind in ('service', 'option', 'copyright', 'generic'))
);

create table if not exists public.quote_templates (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  title text not null,
  notes text not null default '',
  legal_mentions text not null default '',
  deposit_kind text not null default 'percent',
  deposit_value integer not null default 30,
  validity_days integer not null default 31,
  created_at timestamptz not null default now(),
  constraint quote_templates_title check (char_length(btrim(title)) between 2 and 160),
  constraint quote_templates_deposit_kind check (deposit_kind in ('percent', 'amount')),
  constraint quote_templates_validity check (validity_days between 1 and 365)
);

create table if not exists public.quote_template_lines (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.quote_templates (id) on delete cascade,
  catalog_item_id uuid references public.quote_catalog_items (id) on delete set null,
  kind text not null default 'service',
  title text not null,
  description text not null default '',
  quantity numeric(10, 2) not null default 1,
  unit_price_cents integer not null default 0,
  discount_percent numeric(5, 2) not null default 0,
  optional boolean not null default false,
  sort_order integer not null default 0,
  constraint quote_template_lines_kind check (kind in ('service', 'option', 'copyright', 'generic')),
  constraint quote_template_lines_title check (char_length(btrim(title)) between 1 and 160),
  constraint quote_template_lines_qty check (quantity > 0),
  constraint quote_template_lines_price check (unit_price_cents >= 0),
  constraint quote_template_lines_discount check (discount_percent >= 0 and discount_percent <= 100)
);

create table if not exists public.quote_lines (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes (id) on delete cascade,
  catalog_item_id uuid references public.quote_catalog_items (id) on delete set null,
  kind text not null default 'service',
  title text not null,
  description text not null default '',
  quantity numeric(10, 2) not null default 1,
  unit_price_cents integer not null default 0,
  discount_percent numeric(5, 2) not null default 0,
  optional boolean not null default false,
  selected boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint quote_lines_kind check (kind in ('service', 'option', 'copyright', 'generic')),
  constraint quote_lines_title check (char_length(btrim(title)) between 1 and 160),
  constraint quote_lines_description check (char_length(description) <= 2000),
  constraint quote_lines_qty check (quantity > 0),
  constraint quote_lines_price check (unit_price_cents >= 0),
  constraint quote_lines_discount check (discount_percent >= 0 and discount_percent <= 100)
);

create index if not exists quote_catalog_items_vendor_idx on public.quote_catalog_items (vendor_id);
create index if not exists quote_templates_vendor_idx on public.quote_templates (vendor_id);
create index if not exists quote_template_lines_template_idx on public.quote_template_lines (template_id);
create index if not exists quote_lines_quote_idx on public.quote_lines (quote_id, sort_order);

alter table public.quote_catalog_items enable row level security;
alter table public.quote_templates enable row level security;
alter table public.quote_template_lines enable row level security;
alter table public.quote_lines enable row level security;

grant select, insert, update, delete on public.quote_catalog_items to authenticated;
grant select, insert, update, delete on public.quote_templates to authenticated;
grant select, insert, update, delete on public.quote_template_lines to authenticated;
grant select, insert, update, delete on public.quote_lines to authenticated;
grant select, insert, update, delete on public.quote_catalog_items to service_role;
grant select, insert, update, delete on public.quote_templates to service_role;
grant select, insert, update, delete on public.quote_template_lines to service_role;
grant select, insert, update, delete on public.quote_lines to service_role;

drop policy if exists quote_catalog_items_all on public.quote_catalog_items;
create policy quote_catalog_items_all on public.quote_catalog_items
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));

drop policy if exists quote_templates_all on public.quote_templates;
create policy quote_templates_all on public.quote_templates
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));

drop policy if exists quote_template_lines_all on public.quote_template_lines;
create policy quote_template_lines_all on public.quote_template_lines
  for all to authenticated
  using (
    exists (
      select 1 from public.quote_templates t
      where t.id = template_id and public.owns_vendor(t.vendor_id)
    )
  )
  with check (
    exists (
      select 1 from public.quote_templates t
      where t.id = template_id and public.owns_vendor(t.vendor_id)
    )
  );

drop policy if exists quote_lines_select on public.quote_lines;
create policy quote_lines_select on public.quote_lines
  for select to authenticated
  using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_id
        and (
          public.owns_vendor(q.vendor_id)
          or (public.is_wedding_couple(q.wedding_id) and q.status <> 'draft')
        )
    )
  );

drop policy if exists quote_lines_write on public.quote_lines;
create policy quote_lines_write on public.quote_lines
  for all to authenticated
  using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_id and public.owns_vendor(q.vendor_id) and q.status = 'draft'
    )
  )
  with check (
    exists (
      select 1 from public.quotes q
      where q.id = quote_id
        and public.owns_vendor(q.vendor_id)
        and public.is_wedding_vendor(q.wedding_id)
        and q.status = 'draft'
    )
  );

drop policy if exists payment_installments_couple_select on public.payment_installments;
create policy payment_installments_couple_select on public.payment_installments
  for select to authenticated
  using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_id
        and public.is_wedding_couple(q.wedding_id)
        and q.status <> 'draft'
    )
  );

alter table public.payment_installments add column if not exists label text not null default '';
alter table public.payment_installments add column if not exists kind text not null default 'solde';
alter table public.payment_installments drop constraint if exists payment_installments_kind;
alter table public.payment_installments
  add constraint payment_installments_kind check (kind in ('acompte', 'solde', 'echeance'));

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
      greatest(
        0,
        round(quantity * unit_price_cents * (1 - discount_percent / 100.0))
      )
    ), 0)::integer
      into total
    from public.quote_lines
    where quote_id = rec.id and selected;

    if total > 0 then
      update public.quotes set amount_cents = total where id = rec.id;
    end if;
  end if;

  perform public.respond_to_quote(p_id, p_accept, p_reason);
end;
$$;

revoke all on function public.respond_to_quote_with_options(uuid, boolean, text, uuid[]) from public, anon;
grant execute on function public.respond_to_quote_with_options(uuid, boolean, text, uuid[]) to authenticated;
