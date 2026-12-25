import { communities } from "./communities";
self.onmessage = ({
  data,
}: {
  data: {
    cluster: boolean;
    ids: string[];
    pull: number;
    push: number;
    edges: string[][];
  };
}) => {
  const coords = data.ids.map((_, i) => ({
    x: Math.cos(i * 2.4) * Math.sqrt(i + 1),
    y: Math.sin(i * 2.4) * Math.sqrt(i + 1),
  }));
  const index = new Map(data.ids.map((id, i) => [id, i]));
  if (!data.cluster && coords.length < 600)
    for (let pass = 0; pass < 110; pass++) {
      for (const c of coords) {
        c.x *= 0.977;
        c.y *= 0.977;
      }
      for (let i = 0; i < coords.length; i++)
        for (let j = i + 1; j < coords.length; j++) {
          const a = coords[i],
            b = coords[j],
            x = a.x - b.x,
            y = a.y - b.y,
            k = data.push / 1000 / (x * x + y * y + 0.02);
          a.x += x * k;
          b.x -= x * k;
          a.y += y * k;
          b.y -= y * k;
        }
      for (const [u, v] of data.edges) {
        const a = coords[index.get(u)!],
          b = coords[index.get(v)!],
          x = ((a.x - b.x) * data.pull) / 1000,
          y = ((a.y - b.y) * data.pull) / 1000;
        a.x -= x;
        b.x += x;
        a.y -= y;
        b.y += y;
      }
    }
  const groups = data.cluster ? communities(data.ids, data.edges) : [];
  if (data.cluster) {
    const counts = new Map<number, number>();

    const count = new Set(groups).size;
    const columns = Math.ceil(Math.sqrt(count));
    const sizes = new Map<number, number>();
    for (const group of groups) sizes.set(group, (sizes.get(group) ?? 0) + 1);
    groups.forEach((group, i) => {
      const slot = group < 0 ? count - 1 : group;
      const k = counts.get(slot) ?? 0;
      counts.set(slot, k + 1);
      const radius = 0.8 * Math.sqrt((k + 0.5) / sizes.get(group)!);
      const local = {
        x: Math.cos(k * 2.4) * radius,
        y: Math.sin(k * 2.4) * radius,
      };
      coords[i] = {
        x: (slot % columns) * 2.2 + local.x,
        y: Math.floor(slot / columns) * 2.2 + local.y,
      };
    });
  }
  postMessage({ coords, groups });
};
