// Local modularity optimization on a simple, undirected projection.
// Stable iteration and strict improvements make repeated layouts reproducible.
export function communities(ids: string[], edges: string[][]) {
  const index = new Map(ids.map((id, i) => [id, i]));
  const adjacent = ids.map(() => new Set<number>());
  for (const [u, v] of edges) {
    const a = index.get(u),
      b = index.get(v);
    if (a === undefined || b === undefined || a === b) continue;
    adjacent[a].add(b);
    adjacent[b].add(a);
  }
  const groups = ids.map((_, i) => i),
    volume = adjacent.map((s) => s.size);
  const total = volume.reduce((a, b) => a + b, 0);
  for (let pass = 0; pass < 20 && total; pass++) {
    let changed = false;
    adjacent.forEach((neighbors, i) => {
      const degree = neighbors.size;
      if (!degree) return;
      const old = groups[i],
        counts = new Map<number, number>();
      for (const j of neighbors)
        counts.set(groups[j], (counts.get(groups[j]) ?? 0) + 1);
      volume[old] -= degree;
      const score = (g: number) =>
        (counts.get(g) ?? 0) * total - degree * volume[g];
      let best = old;
      for (const g of counts.keys()) if (score(g) > score(best)) best = g;
      volume[best] += degree;
      if (old !== best) {
        groups[i] = best;
        changed = true;
      }
    });
    if (!changed) break;
  }
  const numbering = new Map<number, number>();
  return groups.map((g, i) => {
    if (!adjacent[i].size) return -1;
    if (!numbering.has(g)) numbering.set(g, numbering.size);
    return numbering.get(g)!;
  });
}
