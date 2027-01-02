-- Annulation des candidatures testeurs. Ne pas exécuter depuis cette PR.

drop function if exists public.mark_tester_application_notices_seen();
drop function if exists public.purge_tester_applications(date);
drop function if exists public.mark_tester_application_invited(uuid, uuid);
drop function if exists public.refuse_tester_application(uuid);
drop function if exists public.submit_tester_application(text, text, text, text, text, text, text, text, boolean);
drop function if exists public.tester_places_remaining();
drop table if exists public.tester_application_notice_reads;
drop table if exists public.tester_application_notices;
drop table if exists public.tester_applications;
