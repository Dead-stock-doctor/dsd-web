import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// The same paths nginx.conf serves, so the browser only ever talks to one origin.
// Unlike nginx, this dev proxy does not check the session; approvals are made as the demo manager.
const services = {
  inventory: 8002,
  simulator: 8004,
  orchestrator: 8010,
  memory: 8005,
  learning: 8006,
  b2b_agent: 8204,
}

// The storefront asks who is calling. Here each part of it gets the one role that may use it.
const demo = { shop: 'customer', business: 'business', manage: 'manager' }

export default defineConfig({
  plugins: [react()],
  test: { setupFiles: ['./src/test/setup.ts'] },
  server: {
    port: 5173,
    strictPort: true,
    // Without this, a file read halfway through a save is cached and the page goes blank.
    watch: { awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 30 } },
    proxy: {
      '/api/auth': {
        target: 'http://localhost:8001',
        rewrite: (path) => path.replace('/api', ''),
      },
      ...Object.fromEntries(
        Object.entries(demo).map(([part, role]) => [
          `/api/storefront/${part}`,
          {
            target: 'http://localhost:8011',
            headers: { 'X-User-Id': `demo-${role}`, 'X-User-Email': 'demo@localhost', 'X-User-Role': role },
            rewrite: (path: string) => path.replace('/api/storefront', ''),
          },
        ]),
      ),
      ...Object.fromEntries(
        Object.entries(services).map(([name, port]) => [
          `/api/${name}`,
          {
            target: `http://localhost:${port}`,
            headers: { 'X-User-Email': 'demo@localhost' },
            rewrite: (path: string) => path.replace(`/api/${name}`, ''),
          },
        ]),
      ),
    },
  },
})
