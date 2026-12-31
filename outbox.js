// Schreibvorgänge, die offline nicht ankamen, im Gerät merken und später der Reihe nach senden.
// op: { kind: "update", id, fields } | { kind: "test", answers, at } | { kind: "activity", day, cards }
export function createOutbox(storage, key = "outbox") {
  const read = () => { try { return JSON.parse(storage.getItem(key) || "[]"); } catch { return []; } };
  const write = q => storage.setItem(key, JSON.stringify(q));
  return {
    list: read,
    push(op) {
      const q = read();
      // Mehrere Änderungen am selben Wort bzw. Tag zu einer zusammenfassen
      const i = q.findIndex(o => o.kind === op.kind && (op.kind === "update" ? o.id === op.id : op.kind === "activity" && o.day === op.day));
      if (i < 0) q.push(op);
      else q[i] = op.kind === "update" ? { ...op, fields: { ...q[i].fields, ...op.fields } } : { ...op, cards: Math.max(q[i].cards, op.cards) };
      write(q);
    },
    /** Sendet alles der Reihe nach; bricht beim ersten Fehler ab (Rest bleibt). Liefert die Zahl gesendeter Einträge. */
    async flush(send) {
      let n = 0;
      for (let q = read(); q.length; q = read()) {
        await send(q[0]);
        write(read().slice(1)); n++;
      }
      return n;
    },
  };
}
