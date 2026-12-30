import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/figtree/400.css'
import '@fontsource/figtree/600.css'
import '@fontsource/pixelify-sans/600.css'
import './index.css'
import App from './App'
createRoot(document.getElementById('root')!).render(<BrowserRouter><App /></BrowserRouter>)
