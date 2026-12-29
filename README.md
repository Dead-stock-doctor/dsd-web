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
