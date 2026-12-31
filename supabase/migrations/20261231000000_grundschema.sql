-- Grundschema der Vokabel-App. Im Supabase-Dashboard unter SQL Editor einmal ausführen.
-- Jede Zeile gehört einem Konto; die Regeln (RLS) lassen jeden nur an seine eigenen Daten.

create table if not exists public.words (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  es text not null check (char_length(es) between 1 and 120),
  de text not null check (char_length(de) between 1 and 200),
  ex text check (char_length(ex) <= 300),
  exde text check (char_length(exde) <= 300),
  source text not null default 'eigene' check (source in ('eigene', 'basis')),
  -- Lernstand: interval in Tagen (0 = heute nochmal), due = nächste Wiederholung (null = noch nie gelernt)
  interval integer not null default 0 check (interval >= 0),
  ease real not null default 2.5 check (ease >= 1.3),
  due date,
  learned_on date,  -- Tag der ersten Wiederholung, für das Tageslimit neuer Wörter
  created_at timestamptz not null default now()
);
create index if not exists words_user_due on public.words (user_id, due);

create table if not exists public.tests (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  at timestamptz not null default now(),
  -- [{ word_id, es, de, given, ok, accent }]; es/de als Kopie, damit die Statistik gelöschte Wörter überlebt
  answers jsonb not null check (jsonb_typeof(answers) = 'array')
);
create index if not exists tests_user_at on public.tests (user_id, at);

alter table public.words enable row level security;
alter table public.tests enable row level security;

drop policy if exists own_words on public.words;
create policy own_words on public.words for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists own_tests on public.tests;
create policy own_tests on public.tests for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Wachhalten: Der Workflow keepalive.yml ruft das zweimal pro Woche auf. Liest keine Daten.
create or replace function public.keepalive() returns integer
language sql stable set search_path = '' as $$ select 1 $$;
grant execute on function public.keepalive() to anon, authenticated;
