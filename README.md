<div align="center">

# NetVision

**See how the Internet actually works.**

Follow every packet of a page load (DNS, TCP, TLS and HTTP) as it crosses routers, firewalls, proxies and load balancers. Step through it, inspect each packet, then break the network and watch what changes.

[**▶ Open the live demo**](https://evo-dev-solutions.netlify.app/netvision/) · [Architecture](docs/ARCHITECTURE.md) · [Changelog](CHANGELOG.md)

[![CI](https://github.com/evo-dev-solutions/netvision/actions/workflows/ci.yml/badge.svg)](https://github.com/evo-dev-solutions/netvision/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-db2777.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)
![Runtime dependencies](https://img.shields.io/badge/runtime%20deps-0-0f9d8a.svg)

<img src="docs/screenshot-tls.jpg" alt="NetVision: the TLS handshake highlighted on the network map, with the packet inspector and waterfall" width="100%">

</div>

## Features

|                         |                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 🗺 **Network map**      | Laptop, Wi-Fi, NAT router, ISP, the DNS hierarchy, backbone routers, firewall, load balancer and web servers.                   |
| 📦 **Every packet**     | DNS queries and referrals, the TCP handshake, TLS 1.3, the HTTP request and response, each animated along its real path.        |
| 🧭 **Step by step**     | Previous / next with a plain-language explanation of each packet.                                                               |
| 🔬 **Packet inspector** | IP, UDP/TCP, DNS, TLS and HTTP fields, including NAT rewriting and load-balancer headers.                                       |
| ⏱ **Waterfall**         | How long DNS, TCP, TLS and the request each took, like your browser's devtools.                                                 |
| 💥 **Break it**         | Cut links (routing recalculates), add Wi-Fi loss (timeouts and retransmissions), increase distance, block port 80, add a proxy. |
| 🎓 **Scenarios**        | First visit, repeat visit, plain HTTP, lossy Wi-Fi, backbone cut, far-away server, corporate proxy.                             |
| 🌍 **English & French** | English by default, one click to switch to French (`?lang=fr`).                                                                 |

<img src="docs/screenshot-loss.jpg" alt="A SYN lost on the Wi-Fi hop, about to be retransmitted" width="100%">

> NetVision is an educational model. Latencies are realistic orders of magnitude, not live measurements, and nothing leaves your browser.

## Development

Requires Node.js 22+.

```bash
npm install
npm run build        # bundles to dist/
npm test             # unit tests (routing, journey)
npm run test:e2e     # browser tests with Playwright (run `npx playwright install chromium` once)
npm run check        # everything CI runs
```

| Script                           | Purpose                                                                    |
| -------------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`                    | Rebuild on change                                                          |
| `npx tsx scripts/screenshots.ts` | Regenerates the README screenshots and social card (after `npm run build`) |

## Contributing & security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Evo Dev Solutions. Part of the [Evo Dev Solutions](https://evo-dev-solutions.netlify.app/) open-source collection.
