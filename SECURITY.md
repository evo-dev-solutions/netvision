# Security policy

## Supported versions

Only the latest release on `main` (deployed at https://evo-dev-solutions.netlify.app/netvision/) is supported.

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private vulnerability reporting
(_Security → Report a vulnerability_) on this repository. We aim to acknowledge reports within 72 hours.

## Design notes

- Static site, no backend, no cookies, no analytics and no network requests: the whole network is simulated in the page.
- Strict CSP (`default-src 'self'`, `connect-src 'self'`).
- The address you type is parsed with the URL API and only used as text in the simulation; nothing is fetched.
- All rendered text is escaped; `localStorage` only keeps theme, language and onboarding state.
