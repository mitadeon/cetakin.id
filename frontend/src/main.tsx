import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { queryClient } from './lib/queryClient'

const midtransClientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY?.trim()
if (midtransClientKey) {
  const snapScript = document.createElement('script')
  snapScript.src = 'https://app.sandbox.midtrans.com/snap/snap.js'
  snapScript.dataset.clientKey = midtransClientKey
  document.head.append(snapScript)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
