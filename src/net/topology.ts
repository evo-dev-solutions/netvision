// The network: nodes, links with latency, and shortest-path routing.
export type NodeKind = 'client' | 'router' | 'switch' | 'dns' | 'firewall' | 'proxy' | 'lb' | 'server';

export interface NetNode {
  id: string;
  kind: NodeKind;
  label: string;
  ip: string;
  x: number;
  y: number;
}

export interface Link {
  id: string;
  a: string;
  b: string;
  /** One-way latency in milliseconds. */
  ms: number;
}

export interface Topology {
  nodes: NetNode[];
  links: Link[];
}

const n = (id: string, kind: NodeKind, label: string, ip: string, x: number, y: number): NetNode => ({
  id,
  kind,
  label,
  ip,
  x,
  y,
});
const l = (a: string, b: string, ms: number): Link => ({ id: `${a}-${b}`, a, b, ms });

/** A small but realistic path from a laptop to a load-balanced web service, with the DNS hierarchy on the side. */
export function defaultTopology(): Topology {
  return {
    nodes: [
      n('laptop', 'client', 'Your laptop', '192.168.1.23', 70, 300),
      n('wifi', 'switch', 'Home Wi-Fi', '192.168.1.2', 190, 300),
      n('home', 'router', 'Home router (NAT)', '192.168.1.1 / 86.12.40.7', 310, 300),
      n('proxy', 'proxy', 'Corporate proxy', '86.12.40.90', 310, 430),
      n('isp', 'router', 'ISP router', '86.12.0.1', 440, 300),
      n('resolver', 'dns', 'ISP DNS resolver', '86.12.0.53', 440, 160),
      n('root', 'dns', 'Root server', '198.41.0.4', 340, 60),
      n('tld', 'dns', '.com TLD server', '192.5.6.30', 500, 60),
      n('auth', 'dns', 'example.com nameserver', '205.251.193.10', 660, 60),
      n('ix1', 'router', 'Backbone router A', '4.69.0.1', 580, 230),
      n('ix2', 'router', 'Backbone router B', '62.115.0.1', 580, 380),
      n('edge', 'router', 'Data-centre edge', '203.0.113.1', 720, 300),
      n('fw', 'firewall', 'Firewall', '203.0.113.2', 820, 300),
      n('lb', 'lb', 'Load balancer', '203.0.113.10', 920, 300),
      n('web1', 'server', 'Web server 1', '10.0.0.11', 1030, 230),
      n('web2', 'server', 'Web server 2', '10.0.0.12', 1030, 370),
    ],
    links: [
      l('laptop', 'wifi', 2),
      l('wifi', 'home', 1),
      l('home', 'isp', 8),
      l('home', 'proxy', 2),
      l('proxy', 'isp', 3),
      l('isp', 'resolver', 1),
      l('resolver', 'root', 12),
      l('resolver', 'tld', 14),
      l('resolver', 'auth', 18),
      l('isp', 'ix1', 9),
      l('isp', 'ix2', 12),
      l('ix1', 'edge', 11),
      l('ix2', 'edge', 10),
      l('edge', 'fw', 1),
      l('fw', 'lb', 0.5),
      l('lb', 'web1', 0.3),
      l('lb', 'web2', 0.3),
    ],
  };
}

/** Dijkstra on latency, skipping cut links and, unless allowed, the proxy detour. */
export function route(
  topo: Topology,
  from: string,
  to: string,
  opts: { cut?: Set<string>; avoid?: Set<string>; latencyScale?: number } = {},
): { path: string[]; ms: number } | null {
  const scale = opts.latencyScale ?? 1;
  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  const adj = new Map<string, { to: string; ms: number }[]>();
  for (const lk of topo.links) {
    if (opts.cut?.has(lk.id)) continue;
    for (const [a, b] of [
      [lk.a, lk.b],
      [lk.b, lk.a],
    ] as const) {
      if (!adj.has(a)) adj.set(a, []);
      adj.get(a)!.push({ to: b, ms: lk.ms * scale });
    }
  }
  for (;;) {
    let cur: string | null = null;
    let best = Infinity;
    for (const [k, d] of dist) if (!done.has(k) && d < best) [cur, best] = [k, d];
    if (cur === null) return null;
    if (cur === to) break;
    done.add(cur);
    for (const e of adj.get(cur) ?? []) {
      if (opts.avoid?.has(e.to) && e.to !== to) continue;
      const nd = best + e.ms;
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, cur);
      }
    }
  }
  const path = [to];
  while (path[0] !== from) path.unshift(prev.get(path[0]!)!);
  return { path, ms: dist.get(to)! };
}

export function linkBetween(topo: Topology, a: string, b: string): Link | undefined {
  return topo.links.find((lk) => (lk.a === a && lk.b === b) || (lk.a === b && lk.b === a));
}
