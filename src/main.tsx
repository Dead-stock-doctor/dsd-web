import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LayerProvider } from '@astryxdesign/core/Layer'
import { LinkProvider } from '@astryxdesign/core/Link'
import { Theme } from '@astryxdesign/core/theme'
import './index.css'
import { defaultThemeSlug, themes } from './astryx-themes'
import { App } from './App'
import { AuthGate } from './AuthGate'
import { RouterLink } from './RouterLink'

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={themes[defaultThemeSlug]}>
      <LayerProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <LinkProvider component={RouterLink}>
              <AuthGate>
                <App />
              </AuthGate>
            </LinkProvider>
          </BrowserRouter>
        </QueryClientProvider>
      </LayerProvider>
    </Theme>
  </StrictMode>,
)
