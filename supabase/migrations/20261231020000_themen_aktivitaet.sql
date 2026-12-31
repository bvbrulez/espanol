-- Themen für Vokabeln (z. B. "Familie & Leute") und Lernaktivität pro Tag für Tagesserie und Tagesziel.
-- Nur Ergänzungen: bestehende Zeilen behalten ihren Inhalt, topic ist dort leer.

alter table public.words add column if not exists topic text check (char_length(topic) <= 40);

create table if not exists public.activity (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  cards integer not null default 0 check (cards >= 0),  -- an diesem Tag bewertete Karten
  primary key (user_id, day)
);

alter table public.activity enable row level security;

drop policy if exists own_activity on public.activity;
create policy own_activity on public.activity for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update on public.activity to authenticated;
