-- À RELIRE. Ne pas appliquer avant l'accord de Bastien.
-- vendor_quick_replies est déjà en prod (20261130215143).
-- Le grant y a laissé TRUNCATE, REFERENCES et TRIGGER.

revoke truncate, references, trigger on public.vendor_quick_replies from authenticated, anon;
