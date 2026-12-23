import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import { askForRates } from './ui/live'
import './ui/style.css'

askForRates()
createRoot(document.getElementById('root')!).render(<App />)
