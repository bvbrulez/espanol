// Zugriff auf Supabase. Wer was darf, regeln die Zugriffsregeln in supabase/migrations.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";
import { SUPABASE_KEY, SUPABASE_URL } from "./config.js";

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const run = async q => { const { data, error } = await q; if (error) throw error; return data; };
const COLS = "id,es,de,ex,exde,source,interval,ease,due,learned_on,created_at";

export async function loadWords() {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const page = await run(sb.from("words").select(COLS).order("id").range(from, from + 999));
    all.push(...page);
    if (page.length < 1000) return all;
  }
}
export const loadTests = () => run(sb.from("tests").select("id,at,answers").order("at"));
export const addWords = rows => run(sb.from("words").insert(rows).select(COLS));
export const updateWord = (id, fields) => run(sb.from("words").update(fields).eq("id", id).select(COLS).single());
export const deleteWord = id => run(sb.from("words").delete().eq("id", id));
export const addTest = answers => run(sb.from("tests").insert({ answers }).select("id,at,answers").single());
