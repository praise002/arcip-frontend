import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from '@/App'
import { ConfigError } from '@/components/ConfigError'
import { parseEnv } from '@/lib/env'

const result = parseEnv(import.meta.env)
const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>{result.ok ? <App /> : <ConfigError message={result.message} />}</StrictMode>,
)
