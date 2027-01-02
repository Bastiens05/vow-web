-- Colonne déjà présente sur vow-mvp, absente des fichiers du dépôt.
-- 20261231150000 lit invite_source. IF NOT EXISTS : aucun effet si la colonne existe.
-- Retour arrière : alter table public.invitations drop column if exists invite_source;

alter table public.invitations
  add column if not exists invite_source text not null default 'manual';
