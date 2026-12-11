import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import ResultsApp from './ResultsApp.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ResultsApp />
  </StrictMode>,
)
