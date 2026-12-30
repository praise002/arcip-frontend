import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from '@/App'
import { ConfigError } from '@/components/ConfigError'
import '@/lib/auth'
import { parseEnv } from '@/lib/env'
import { initMonitoring } from '@/lib/monitoring'
import { createQueryClient } from '@/lib/query'

const result = parseEnv(import.meta.env)
initMonitoring(result.ok ? result.env.VITE_SENTRY_DSN : undefined)
const queryClient = createQueryClient()
const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    {result.ok ? (
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    ) : (
      <ConfigError message={result.message} />
    )}
  </StrictMode>,
)
