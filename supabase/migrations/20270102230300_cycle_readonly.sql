-- Lecture seule après essai : nouvelles tables du cycle devis / contrat.
-- Fichier de migration seulement : ne pas appliquer depuis cette PR.

do $$
declare
  target text;
begin
  foreach target in array array[
    'quote_catalog_items',
    'quote_templates',
    'quote_template_lines',
    'quote_lines',
    'vendor_contract_templates',
    'wedding_contracts',
    'contract_signers'
  ]
  loop
    if not exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = target
    ) then
      continue;
    end if;
    execute format('drop policy if exists %I on public.%I', target || '_readonly_insert', target);
    execute format('drop policy if exists %I on public.%I', target || '_readonly_update', target);
    execute format('drop policy if exists %I on public.%I', target || '_readonly_delete', target);
    execute format(
      'create policy %I on public.%I as restrictive for insert to authenticated with check (public.vendor_writes_allowed())',
      target || '_readonly_insert',
      target
    );
    execute format(
      'create policy %I on public.%I as restrictive for update to authenticated using (public.vendor_writes_allowed()) with check (public.vendor_writes_allowed())',
      target || '_readonly_update',
      target
    );
    execute format(
      'create policy %I on public.%I as restrictive for delete to authenticated using (public.vendor_writes_allowed())',
      target || '_readonly_delete',
      target
    );
  end loop;
end;
$$;
