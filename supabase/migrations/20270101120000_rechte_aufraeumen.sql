-- Überflüssige Tabellenrechte entziehen (Verteidigung in der Tiefe).
-- Die App braucht ohne Anmeldung keinen Tabellenzugriff, angemeldet nur lesen/schreiben/löschen
-- der eigenen Zeilen (RLS). TRUNCATE umgeht RLS, REFERENCES und TRIGGER braucht die App nicht.
revoke all on public.words, public.tests, public.activity from anon;
revoke truncate, references, trigger on public.words, public.tests, public.activity from authenticated;

-- Dasselbe für künftige Tabellen, die der Inhaber (postgres) in public anlegt.
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke truncate, references, trigger on tables from authenticated;
