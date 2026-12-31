<!-- repo-header -->
# dsd-web

Part of Dead Stock Doctor: the whole system, its docs and how to run it are in [dead-stock-doctor/dsd-platform](https://github.com/dead-stock-doctor/dsd-platform).

**In short:**

- The manager dashboard (React + Vite + TypeScript) and nginx in front of every service.
- Pages: Today's prices, Inventory, Offers, Lessons, Learning curve, Post-mortems, Business, What-if.
- `/demo` walks a presenter through one day and the learning curve, step by step.
- Also serves the shop and the business portal.
- Shows only real data; empty views say how to load the demo snapshot.

- **Owner:** Mohammad (B), team `@dead-stock-doctor/team-orchestration`
- **Port:** 5173 (nginx serves the built app and proxies `/api/<service>/` to the services; see `nginx.conf`)
- **Image:** `ghcr.io/dead-stock-doctor/dsd-web:<git sha>` (and `:main`)

## Run and test

```sh
npm ci
npm run dev        # Vite dev server; the services from dsd-platform (make up) answer the API calls
npm run lint && npm test && npm run build
docker build -t dsd-web .
```

The B2B results test compares the page's copy with `results/b2b_10.json` when dsd-platform is cloned next to this
repo (`make clone-all`); on its own it skips that one check.

<!-- /repo-header -->

# web

Manager dashboard (:5173): React, Vite and TypeScript, with Astryx components and Recharts. Pages:
a public home page (`/`), then Today's prices (`/today`), Inventory, Offers and deals, Orders, Lessons, Learning curve and, for managers, Businesses and Accounts behind sign-in.
Customers get the shop (`/shop`) and businesses the portal (`/business`), both in `src/shop/`; neither can open the dashboard.

- **Owner:** B

The browser calls only `/api/<service>/...` on its own origin, so no service needs CORS and
`VITE_API_BASE` is not used. In Docker, `nginx.conf` forwards those paths after auth approves the request.
`npm run dev` forwards them to localhost ports without that check, and works when auth is not running.

```sh
npm install
npm run dev      # needs inventory, simulator, orchestrator, memory, learning and storefront
npm test
npm run lint
npm run build
```
