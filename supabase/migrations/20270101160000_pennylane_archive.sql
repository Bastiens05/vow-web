-- Historique Pennylane en lecture seule, et réglage du prochain numéro. Idempotent. Non appliqué.

create table if not exists public.pennylane_archives (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendor_profiles (id) on delete cascade,
  kind text not null check (kind in ('facture', 'devis', 'avoir')),
  number_label text not null,
  number integer not null,
  issued_on text,
  client_name text not null default '',
  amount_cents integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.pennylane_archives enable row level security;
grant select, insert, delete on public.pennylane_archives to authenticated;

drop policy if exists pennylane_archives_owner on public.pennylane_archives;
create policy pennylane_archives_owner on public.pennylane_archives
  for all to authenticated
  using (public.owns_vendor(vendor_id))
  with check (public.owns_vendor(vendor_id));

create or replace function public.set_next_invoice_number(p_next integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  vid uuid;
  last_issued integer;
begin
  select id into vid from public.vendor_profiles where user_id = auth.uid();
  if vid is null or p_next is null or p_next < 1 then
    raise exception 'Numéro refusé';
  end if;
  select coalesce(max(number), 0) into last_issued from public.invoices where vendor_id = vid;
  if p_next <> last_issued + 1 and p_next <= last_issued then
    raise exception 'Numéro déjà utilisé';
  end if;
  insert into public.vendor_invoice_counters (vendor_id, last_number)
  values (vid, p_next - 1)
  on conflict (vendor_id) do update set last_number = excluded.last_number;
  return p_next;
end;
$$;

revoke all on function public.set_next_invoice_number(integer) from public, anon;
grant execute on function public.set_next_invoice_number(integer) to authenticated;
