import logo from './assets/logo.png'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/figtree/400.css'
import '@fontsource/figtree/600.css'
import '@fontsource/pixelify-sans/600.css'
import '@fontsource/figtree/800.css'
import './index.css'
import App from './App'
createRoot(document.getElementById('root')!).render(<BrowserRouter><App /></BrowserRouter>)
document.title = 'Kronos'
addEventListener('pointermove', e => {
  const root = document.documentElement.style
  root.setProperty('--mx', String(e.clientX / innerWidth - 0.5))
  root.setProperty('--my', String(e.clientY / innerHeight - 0.5))
})
const icon = document.createElement('link')
icon.rel = 'icon'; icon.href = logo
document.head.append(icon)
