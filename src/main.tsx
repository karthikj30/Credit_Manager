import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import { useAccount, WithAccount } from './ui/account'
import { openShelf } from './ui/box'
import { askForRates } from './ui/live'
import './ui/style.css'

askForRates()
/** A new person means a fresh app, so nothing of the last one stays on screen. */
function Start() {
  const { id } = useAccount()
  openShelf(id)
  return <App key={id || 'guest'} />
}
createRoot(document.getElementById('root')!).render(<WithAccount><Start /></WithAccount>)
