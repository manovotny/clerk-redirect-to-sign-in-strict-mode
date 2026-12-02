import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'

// ?strict=0 renders without <StrictMode> so the two runs can be compared.
const strict = new URLSearchParams(window.location.search).get('strict') !== '0'
const app = (
  <BrowserRouter>
    <App />
  </BrowserRouter>
)

createRoot(document.getElementById('root')!).render(strict ? <StrictMode>{app}</StrictMode> : app)
