import type { Relationship } from "./network";
export function similar(vectors: Map<string, number[]>) {
  const entries = [...vectors].slice(0, 300).map(([id, v]) => {
    const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    return { id, v: v.map((x) => x / (norm || 1)) };
  });
  const result: Relationship[] = [];
  for (let i = 0; i < entries.length; i++) {
    const a = entries[i];
    let best = 0.8,
      target = "";
    for (let j = i + 1; j < entries.length; j++) {
      const b = entries[j];
      if (a.v.length !== b.v.length) continue;
      let score = 0;
      for (let k = 0; k < a.v.length; k++) score += a.v[k] * b.v[k];
      if (score > best) {
        best = score;
        target = b.id;
      }
    }
    if (target) result.push({ source: a.id, target, kind: "Similarity" });
  }
  return result;
}
