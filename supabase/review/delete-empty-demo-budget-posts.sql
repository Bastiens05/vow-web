-- À relire. Ne pas exécuter depuis l'agent.
-- Mariage de démo Camille & Louis. Lancer d'abord le select : il doit montrer les 2 postes vides.
select id, label, planned_cents, actual_cents
from public.budget_posts
where wedding_id = '70a98cad-463e-431b-9a77-dff6d7c81883'
  and planned_cents = 0
  and actual_cents = 0
  and not exists (
    select 1 from public.budget_deposits d where d.post_id = budget_posts.id
  );

delete from public.budget_posts
where wedding_id = '70a98cad-463e-431b-9a77-dff6d7c81883'
  and planned_cents = 0
  and actual_cents = 0
  and not exists (
    select 1 from public.budget_deposits d where d.post_id = budget_posts.id
  );
