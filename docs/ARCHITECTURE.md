# Architecture

NetVision is a static TypeScript app (esbuild, no framework, no network access).

```
src/net/topology.ts  nodes, links with one-way latency, Dijkstra routing (cut links, proxy avoidance)
src/net/journey.ts   builds the ordered list of packets for one page load, with timings, loss and layers
src/main.ts          SVG map, packet animation, step controls, inspector, waterfall, scenarios
src/i18n.ts          English / French text, including an explanation for every packet type
```

## The journey model

`buildJourney(topology, options)` walks through a page load the way a browser does:

1. **DNS** – unless cached, the laptop queries its resolver, which walks root → .com → authoritative and caches the answer.
2. **Proxy** (optional) – TCP to the proxy, then `CONNECT host:443` (HTTPS) or a forwarded request (HTTP).
3. **TCP** – SYN, SYN-ACK, ACK with the load balancer. If plain HTTP is blocked, the SYN dies at the firewall and the load fails.
4. **TLS 1.3** – ClientHello, the server's single flight (key share, certificate, signature, Finished), client Finished.
5. **HTTP** – request to the load balancer, forwarded to a web server (round robin per visit, or least connections), server time, response back.

Each packet is routed on the current topology with Dijkstra on latency. Its duration is the sum of link latencies on its path (times the distance factor). On the Wi-Fi hop a seeded random draw can drop it; the sender then waits for its timeout (1 s for SYN and DNS, 200 ms for data) and sends it again. Steps are strictly sequential, which matches a single connection's handshakes and makes the waterfall exact.

These are realistic orders of magnitude, not measurements; the UI says so.

## Tests

Unit tests cover routing and rerouting, the exact packet sequence of a cold HTTPS load, DNS caching, firewall blocking, retransmissions, proxy tunnels, load balancing and unreachable destinations. Playwright tests drive the UI end to end, including scenarios, link cutting, the French switch and a phone-sized layout.
