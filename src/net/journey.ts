// Builds the packet-by-packet journey of one page load. Educational model: timings come from link latencies.
import { route, type Topology } from './topology';

export type Phase = 'dns' | 'proxy' | 'tcp' | 'tls' | 'http';

export interface Options {
  host: string;
  path: string;
  https: boolean;
  dnsCached: boolean;
  proxy: boolean;
  /** Packet loss on the Wi-Fi hop, 0..1. */
  loss: number;
  latencyScale: number;
  firewallBlocksHttp: boolean;
  cut: string[];
  lb: 'round-robin' | 'least-conn';
  seed: number;
  /** How many page loads already hit the load balancer (for round robin). */
  visit: number;
}

export const DEFAULT_OPTIONS: Options = {
  host: 'shop.example.com',
  path: '/cart',
  https: true,
  dnsCached: false,
  proxy: false,
  loss: 0,
  latencyScale: 1,
  firewallBlocksHttp: true,
  cut: [],
  lb: 'round-robin',
  seed: 3,
  visit: 0,
};

export interface Layer {
  name: string;
  fields: [string, string][];
}

export interface Step {
  id: number;
  phase: Phase;
  kind: string;
  from: string;
  to: string;
  path: string[];
  t0: number;
  dur: number;
  /** Index of the hop where the packet was lost, if it was. */
  lostAt: number | null;
  blockedAt: string | null;
  layers: Layer[];
  vars: Record<string, string | number>;
}

export interface Journey {
  steps: Step[];
  ok: boolean;
  error: 'blocked' | 'unreachable' | null;
  server: string | null;
  phases: Partial<Record<Phase, [number, number]>>;
  ttfb: number;
  total: number;
}

const SERVER_MS = 24;
const RTO_SYN = 1000;
const RTO_DATA = 200;
const DNS_RETRY = 1000;

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildJourney(topo: Topology, o: Options): Journey {
  const rand = rng(o.seed);
  const cut = new Set(o.cut);
  const steps: Step[] = [];
  const phases: Journey['phases'] = {};
  let t = 0;
  let error: Journey['error'] = null;
  const ip = (id: string): string =>
    topo.nodes
      .find((x) => x.id === id)
      ?.ip.split(' / ')
      .pop() ?? id;
  const clientPort = 51514;
  const port = o.https ? 443 : 80;
  const scheme = o.https ? 'HTTPS' : 'HTTP';
  // Without the proxy, the direct path never detours through it.
  const avoid = new Set(o.proxy ? [] : ['proxy']);

  const pathMs = (path: string[]): number => {
    let ms = 0;
    for (let i = 1; i < path.length; i++) {
      const lk = topo.links.find((x) => (x.a === path[i - 1] && x.b === path[i]) || (x.b === path[i - 1] && x.a === path[i]))!;
      ms += lk.ms * o.latencyScale;
    }
    return Math.round(ms * 10) / 10;
  };

  const routeVia = (from: string, to: string, via?: string): string[] | null => {
    if (via) {
      const a = route(topo, from, via, { cut, avoid: new Set() });
      const b = route(topo, via, to, { cut, avoid: new Set() });
      return a && b ? [...a.path, ...b.path.slice(1)] : null;
    }
    return route(topo, from, to, { cut, avoid })?.path ?? null;
  };

  const mark = (phase: Phase, start: number): void => {
    const p = phases[phase];
    phases[phase] = [p ? p[0] : start, t];
  };

  /** Sends one packet; on Wi-Fi loss the sender waits for its timeout and sends again. */
  const send = (
    phase: Phase,
    kind: string,
    from: string,
    to: string,
    layers: Layer[],
    vars: Record<string, string | number> = {},
    opts: { via?: string; rto?: number; blockAt?: string } = {},
  ): boolean => {
    const path = routeVia(from, to, opts.via);
    if (!path) {
      error = 'unreachable';
      return false;
    }
    for (let attempt = 0; attempt < 4; attempt++) {
      const wifiHop = path.findIndex(
        (id, i) => i > 0 && ((path[i - 1] === 'laptop' && id === 'wifi') || (path[i - 1] === 'wifi' && id === 'laptop')),
      );
      const lost = wifiHop > 0 && rand() < o.loss;
      const blockedIdx = opts.blockAt ? path.indexOf(opts.blockAt) : -1;
      const start = t;
      if (blockedIdx >= 0) {
        const partial = path.slice(0, blockedIdx + 1);
        steps.push({
          id: steps.length,
          phase,
          kind,
          from,
          to,
          path: partial,
          t0: start,
          dur: pathMs(partial),
          lostAt: null,
          blockedAt: opts.blockAt!,
          layers,
          vars: { ...vars, attempt: attempt + 1 },
        });
        t += pathMs(partial);
        return false;
      }
      const dur = lost ? pathMs(path.slice(0, wifiHop + 1)) : pathMs(path);
      steps.push({
        id: steps.length,
        phase,
        kind,
        from,
        to,
        path: lost ? path.slice(0, wifiHop + 1) : path,
        t0: start,
        dur,
        lostAt: lost ? wifiHop : null,
        blockedAt: null,
        layers,
        vars: { ...vars, attempt: attempt + 1 },
      });
      if (!lost) {
        t += dur;
        return true;
      }
      t += opts.rto ?? RTO_DATA;
    }
    error = 'unreachable';
    return false;
  };

  const ipL = (src: string, dst: string, proto: string, ttl = 64): Layer => ({
    name: 'IP',
    fields: [
      ['src', src],
      ['dst', dst],
      ['protocol', proto],
      ['TTL', String(ttl)],
    ],
  });
  const tcpL = (sport: number, dport: number, flags: string, seq: number, ack: number | null): Layer => ({
    name: 'TCP',
    fields: [
      ['ports', `${sport} → ${dport}`],
      ['flags', flags],
      ['seq', String(seq)],
      ['ack', ack === null ? '—' : String(ack)],
    ],
  });

  // ---------- DNS ----------
  let start = t;
  const target = '203.0.113.10';
  if (o.dnsCached) {
    steps.push({
      id: steps.length,
      phase: 'dns',
      kind: 'dns-cache',
      from: 'laptop',
      to: 'laptop',
      path: ['laptop'],
      t0: t,
      dur: 0,
      lostAt: null,
      blockedAt: null,
      layers: [{ name: 'DNS', fields: [['cache', `${o.host} → ${target} (TTL 300 s)`]] }],
      vars: { host: o.host },
    });
  } else {
    const q = (name: string): Layer => ({ name: 'DNS', fields: [['question', `${name} A ?`]] });
    const udp = (sp: number, dp: number): Layer => ({ name: 'UDP', fields: [['ports', `${sp} → ${dp}`]] });
    const ok =
      send(
        'dns',
        'dns-query',
        'laptop',
        'resolver',
        [ipL('192.168.1.23 → (NAT) 86.12.40.7', ip('resolver'), 'UDP'), udp(53000, 53), q(o.host)],
        { host: o.host },
        { rto: DNS_RETRY },
      ) &&
      send('dns', 'dns-root', 'resolver', 'root', [ipL(ip('resolver'), ip('root'), 'UDP'), udp(40001, 53), q(o.host)], {
        host: o.host,
      }) &&
      send(
        'dns',
        'dns-root-ref',
        'root',
        'resolver',
        [
          ipL(ip('root'), ip('resolver'), 'UDP'),
          udp(53, 40001),
          { name: 'DNS', fields: [['referral', '.com → a.gtld-servers.net']] },
        ],
        {},
      ) &&
      send('dns', 'dns-tld', 'resolver', 'tld', [ipL(ip('resolver'), ip('tld'), 'UDP'), udp(40002, 53), q(o.host)], {
        host: o.host,
      }) &&
      send(
        'dns',
        'dns-tld-ref',
        'tld',
        'resolver',
        [
          ipL(ip('tld'), ip('resolver'), 'UDP'),
          udp(53, 40002),
          { name: 'DNS', fields: [['referral', 'example.com → ns-1.example.com']] },
        ],
        {},
      ) &&
      send('dns', 'dns-auth', 'resolver', 'auth', [ipL(ip('resolver'), ip('auth'), 'UDP'), udp(40003, 53), q(o.host)], {
        host: o.host,
      }) &&
      send(
        'dns',
        'dns-auth-ans',
        'auth',
        'resolver',
        [
          ipL(ip('auth'), ip('resolver'), 'UDP'),
          udp(53, 40003),
          {
            name: 'DNS',
            fields: [
              ['answer', `${o.host} A ${target}`],
              ['TTL', '300'],
            ],
          },
        ],
        { host: o.host, ip: target },
      ) &&
      send(
        'dns',
        'dns-answer',
        'resolver',
        'laptop',
        [
          ipL(ip('resolver'), '86.12.40.7 → (NAT) 192.168.1.23', 'UDP'),
          udp(53, 53000),
          { name: 'DNS', fields: [['answer', `${o.host} A ${target}`]] },
        ],
        { host: o.host, ip: target },
        { rto: DNS_RETRY },
      );
    if (!ok) return finish();
  }
  mark('dns', start);

  // ---------- proxy tunnel ----------
  const via = o.proxy ? 'proxy' : undefined;
  if (o.proxy) {
    start = t;
    const ok =
      send(
        'proxy',
        'tcp-syn',
        'laptop',
        'proxy',
        [ipL('192.168.1.23', ip('proxy'), 'TCP'), tcpL(clientPort, 3128, 'SYN', 0, null)],
        { port: 3128 },
        { rto: RTO_SYN },
      ) &&
      send(
        'proxy',
        'tcp-synack',
        'proxy',
        'laptop',
        [ipL(ip('proxy'), '192.168.1.23', 'TCP'), tcpL(3128, clientPort, 'SYN, ACK', 0, 1)],
        {},
      ) &&
      send(
        'proxy',
        'tcp-ack',
        'laptop',
        'proxy',
        [ipL('192.168.1.23', ip('proxy'), 'TCP'), tcpL(clientPort, 3128, 'ACK', 1, 1)],
        {},
      ) &&
      send(
        'proxy',
        o.https ? 'proxy-connect' : 'proxy-forward',
        'laptop',
        'proxy',
        [
          ipL('192.168.1.23', ip('proxy'), 'TCP'),
          {
            name: 'HTTP',
            fields: [['request', o.https ? `CONNECT ${o.host}:443 HTTP/1.1` : `GET http://${o.host}${o.path} HTTP/1.1`]],
          },
        ],
        { host: o.host },
      );
    if (!ok) return finish();
    mark('proxy', start);
  }

  // ---------- TCP handshake with the load balancer ----------
  start = t;
  const src = o.proxy ? ip('proxy') : '86.12.40.7';
  const synOk = send(
    'tcp',
    'tcp-syn',
    o.proxy ? 'proxy' : 'laptop',
    'lb',
    [ipL(o.proxy ? src : `192.168.1.23 → (NAT) ${src}`, target, 'TCP'), tcpL(clientPort, port, 'SYN', 0, null)],
    { port },
    { rto: RTO_SYN, ...(!o.https && o.firewallBlocksHttp ? { blockAt: 'fw' } : {}) },
  );
  if (!synOk) {
    if (!error) error = 'blocked';
    mark('tcp', start);
    return finish();
  }
  const ok2 =
    send(
      'tcp',
      'tcp-synack',
      'lb',
      o.proxy ? 'proxy' : 'laptop',
      [ipL(target, src, 'TCP'), tcpL(port, clientPort, 'SYN, ACK', 0, 1)],
      { port },
    ) &&
    send('tcp', 'tcp-ack', o.proxy ? 'proxy' : 'laptop', 'lb', [ipL(src, target, 'TCP'), tcpL(clientPort, port, 'ACK', 1, 1)], {
      port,
    });
  if (!ok2) return finish();
  if (o.proxy && o.https)
    send(
      'proxy',
      'proxy-established',
      'proxy',
      'laptop',
      [{ name: 'HTTP', fields: [['response', 'HTTP/1.1 200 Connection established']] }],
      {},
    );
  mark('tcp', start);

  // ---------- TLS 1.3 ----------
  if (o.https) {
    start = t;
    const ok3 =
      send(
        'tls',
        'tls-hello',
        'laptop',
        'lb',
        [
          ipL(src, target, 'TCP'),
          {
            name: 'TLS 1.3',
            fields: [
              ['record', 'ClientHello'],
              ['SNI', o.host],
              ['key share', 'X25519'],
              ['ALPN', 'h2, http/1.1'],
            ],
          },
        ],
        { host: o.host },
        { via },
      ) &&
      send(
        'tls',
        'tls-server',
        'lb',
        'laptop',
        [
          ipL(target, src, 'TCP'),
          {
            name: 'TLS 1.3',
            fields: [
              ['records', 'ServerHello, EncryptedExtensions, Certificate, CertificateVerify, Finished'],
              ['certificate', `CN=${o.host}, issued by a trusted CA`],
              ['cipher', 'TLS_AES_128_GCM_SHA256'],
            ],
          },
        ],
        { host: o.host },
        { via },
      ) &&
      send(
        'tls',
        'tls-finished',
        'laptop',
        'lb',
        [
          ipL(src, target, 'TCP'),
          {
            name: 'TLS 1.3',
            fields: [
              ['record', 'Finished'],
              ['state', 'keys derived, application data encrypted'],
            ],
          },
        ],
        {},
        { via },
      );
    if (!ok3) return finish();
    mark('tls', start);
  }

  // ---------- HTTP request through the load balancer ----------
  start = t;
  // Round robin alternates per visit; least connections picks the less busy server (web 2 carries less background load here).
  const server = o.lb === 'round-robin' ? (o.visit % 2 === 0 ? 'web1' : 'web2') : 'web2';
  const enc = o.https ? ' (encrypted on the wire)' : '';
  const reqLayer: Layer = {
    name: o.https ? 'HTTP (inside TLS)' : 'HTTP',
    fields: [
      ['request', `GET ${o.path} HTTP/1.1${enc}`],
      ['Host', o.host],
      ['Accept', 'text/html'],
    ],
  };
  const ok4 =
    send('http', 'http-req', 'laptop', 'lb', [ipL(src, target, 'TCP'), reqLayer], { path: o.path, scheme }, { via }) &&
    send(
      'http',
      'lb-forward',
      'lb',
      server,
      [
        ipL('10.0.0.1', ip(server), 'TCP'),
        {
          name: 'HTTP',
          fields: [
            ['request', `GET ${o.path} HTTP/1.1`],
            ['X-Forwarded-For', '86.12.40.7'],
            ['X-Forwarded-Proto', o.https ? 'https' : 'http'],
          ],
        },
      ],
      { server: topo.nodes.find((x) => x.id === server)!.label, algo: o.lb },
    );
  if (!ok4) return finish();
  t += SERVER_MS; // server work does not scale with network latency
  const ok5 = send(
    'http',
    'server-res',
    server,
    'lb',
    [
      ipL(ip(server), '10.0.0.1', 'TCP'),
      {
        name: 'HTTP',
        fields: [
          ['status', '200 OK'],
          ['Content-Type', 'text/html; charset=utf-8'],
          ['Content-Length', '18 342'],
        ],
      },
    ],
    { ms: SERVER_MS },
  );
  if (!ok5) return finish();
  const ok6 = send(
    'http',
    'http-res',
    'lb',
    'laptop',
    [
      ipL(target, src, 'TCP'),
      {
        name: o.https ? 'HTTP (inside TLS)' : 'HTTP',
        fields: [
          ['status', '200 OK'],
          ['body', '18 KB of HTML'],
        ],
      },
    ],
    { scheme },
    { via },
  );
  mark('http', start);
  return finish(ok6 ? server : null);

  function finish(srv: string | null = null): Journey {
    const ttfb = steps.length ? steps[steps.length - 1]!.t0 + steps[steps.length - 1]!.dur : 0;
    return { steps, ok: !error && srv !== null, error, server: srv, phases, ttfb, total: t };
  }
}
