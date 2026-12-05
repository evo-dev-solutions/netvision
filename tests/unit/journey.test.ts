import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildJourney, DEFAULT_OPTIONS, type Options } from '../../src/net/journey';
import { defaultTopology, route } from '../../src/net/topology';

const topo = defaultTopology();
const run = (o: Partial<Options> = {}) => buildJourney(topo, { ...DEFAULT_OPTIONS, ...o });
const kinds = (o: Partial<Options> = {}) => run(o).steps.map((s) => s.kind);

describe('routing', () => {
  test('shortest path by latency, rerouting around a cut link', () => {
    const r = route(topo, 'laptop', 'lb', { avoid: new Set(['proxy']) })!;
    assert.deepEqual(r.path, ['laptop', 'wifi', 'home', 'isp', 'ix1', 'edge', 'fw', 'lb']);
    const r2 = route(topo, 'laptop', 'lb', { avoid: new Set(['proxy']), cut: new Set(['ix1-edge']) })!;
    assert.ok(r2.path.includes('ix2'));
    assert.ok(r2.ms > r.ms);
    assert.equal(route(topo, 'laptop', 'lb', { cut: new Set(['laptop-wifi']) }), null);
  });
});

describe('page load journey', () => {
  test('cold HTTPS visit: DNS hierarchy, TCP, TLS 1.3, HTTP via the load balancer', () => {
    const j = run();
    assert.equal(j.ok, true);
    assert.deepEqual(kinds(), [
      'dns-query',
      'dns-root',
      'dns-root-ref',
      'dns-tld',
      'dns-tld-ref',
      'dns-auth',
      'dns-auth-ans',
      'dns-answer',
      'tcp-syn',
      'tcp-synack',
      'tcp-ack',
      'tls-hello',
      'tls-server',
      'tls-finished',
      'http-req',
      'lb-forward',
      'server-res',
      'http-res',
    ]);
    // Steps are sequential and phases cover them.
    for (let i = 1; i < j.steps.length; i++) assert.ok(j.steps[i]!.t0 >= j.steps[i - 1]!.t0 + j.steps[i - 1]!.dur - 1e-9);
    assert.ok(j.phases.dns && j.phases.tcp && j.phases.tls && j.phases.http);
    assert.ok(j.phases.tls![1] - j.phases.tls![0] > 50, 'TLS costs about one and a half round trips');
  });

  test('cached DNS skips the hierarchy and is faster', () => {
    const cold = run();
    const warm = run({ dnsCached: true });
    assert.equal(warm.steps[0]!.kind, 'dns-cache');
    assert.ok(!kinds({ dnsCached: true }).includes('dns-root'));
    assert.ok(warm.total < cold.total - 50);
  });

  test('plain HTTP is stopped by the firewall; allowed when the rule is off', () => {
    const blocked = run({ https: false });
    assert.equal(blocked.ok, false);
    assert.equal(blocked.error, 'blocked');
    assert.equal(blocked.steps.at(-1)!.blockedAt, 'fw');
    const open = run({ https: false, firewallBlocksHttp: false });
    assert.equal(open.ok, true);
    assert.ok(!open.steps.some((s) => s.phase === 'tls'));
  });

  test('Wi-Fi loss causes retransmissions after a timeout', () => {
    const lossy = run({ loss: 0.5, seed: 11 });
    const lost = lossy.steps.filter((s) => s.lostAt !== null);
    assert.ok(lost.length > 0);
    assert.ok(lossy.total > run().total + 150);
    const next = lossy.steps[lost[0]!.id + 1]!;
    assert.equal(next.kind, lost[0]!.kind, 'the same packet is sent again');
    assert.equal(next.vars.attempt, 2);
  });

  test('a cut backbone link reroutes; distance scales latency', () => {
    const normal = run();
    const rerouted = run({ cut: ['ix1-edge'] });
    assert.ok(rerouted.steps.find((s) => s.kind === 'tcp-syn')!.path.includes('ix2'));
    assert.ok(rerouted.total > normal.total);
    assert.ok(run({ latencyScale: 5 }).total > normal.total * 3);
  });

  test('proxy adds a CONNECT tunnel; load balancing alternates servers', () => {
    const k = kinds({ proxy: true });
    assert.ok(k.includes('proxy-connect') && k.includes('proxy-established'));
    assert.ok(
      run({ proxy: true })
        .steps.find((s) => s.kind === 'tls-hello')!
        .path.includes('proxy'),
    );
    assert.equal(run({ visit: 0 }).server, 'web1');
    assert.equal(run({ visit: 1 }).server, 'web2');
    assert.equal(run({ lb: 'least-conn' }).server, 'web2');
  });

  test('cutting the only access link makes the site unreachable', () => {
    const j = run({ cut: ['laptop-wifi'] });
    assert.equal(j.ok, false);
    assert.equal(j.error, 'unreachable');
  });
});
