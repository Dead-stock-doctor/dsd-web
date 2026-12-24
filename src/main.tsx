import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './motion' // before the router: see the popstate note there
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { LayerProvider } from '@astryxdesign/core/Layer'
import { Theme } from '@astryxdesign/core/theme'
import '@astryxdesign/theme-neutral/fonts.css'
import './index.css'
import './theme/fresh.css'
import { freshTheme } from './theme/fresh'
import { queryClient } from './queries'
import { routes } from './routes'

const router = createBrowserRouter(routes)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={freshTheme} mode="light">
      <LayerProvider>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </LayerProvider>
    </Theme>
  </StrictMode>,
)
