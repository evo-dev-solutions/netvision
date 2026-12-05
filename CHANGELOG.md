# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com), versioning: SemVer.

## [1.0.0] - 2026-12-05

### Added

- Interactive network map: laptop, Wi-Fi, home router with NAT, corporate proxy, ISP router, DNS hierarchy (resolver, root, .com, authoritative), two backbone routers, data-centre edge, firewall, load balancer and two web servers.
- Packet-by-packet page load: recursive DNS resolution, TCP three-way handshake, TLS 1.3 handshake, HTTP request through the load balancer and back.
- Step-by-step mode with plain-language explanations, a layered packet inspector (IP, UDP/TCP, DNS, TLS, HTTP) and a waterfall of DNS, TCP, TLS and request time.
- Shortest-path routing by latency, link cutting with automatic rerouting, Wi-Fi packet loss with timeouts and retransmissions, distance scaling, firewall rule for plain HTTP, proxy CONNECT tunnel, round-robin and least-connections load balancing.
- Seven scenarios: first visit, repeat visit, plain HTTP, lossy Wi-Fi, backbone cut, far-away server, corporate proxy.
- English interface by default with a French switch (`?lang=fr`); light and dark themes; keyboard stepping; responsive layout.
