-- Neue Supabase-Projekte geben Tabellen nicht mehr automatisch für die Data API frei.
-- Angemeldete Nutzer dürfen lesen und schreiben; welche Zeilen, bestimmen die Regeln (RLS) im Grundschema.
-- Anonyme Anfragen bekommen nichts.
grant select, insert, update, delete on public.words, public.tests to authenticated;
