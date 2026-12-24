import { ClerkProvider, SignIn, useClerk, UserButton, useUser } from '@clerk/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { returning, type Account } from './account'
import { useTheme } from './theme'

const HOME = '/#home'
/** The app's own colours, so the sign-in window matches in light and dark. */
const LOOK = {
  light: { colorPrimary: '#12349c', colorPrimaryForeground: '#ffffff', colorBackground: '#ffffff', colorForeground: '#0d1833', colorMutedForeground: '#52607d', colorInput: '#ffffff', colorInputForeground: '#0d1833', colorNeutral: '#0d1833' },
  dark: { colorPrimary: '#ffc531', colorPrimaryForeground: '#1c1a10', colorBackground: '#121a2d', colorForeground: '#e9effc', colorMutedForeground: '#a3b1cd', colorInput: '#1b2540', colorInputForeground: '#e9effc', colorNeutral: '#e9effc' },
}

/** Sign-in by Clerk. It handles the password, codes and Google; this app only learns an id and a first name. */
export default function Clerk({ publicKey, tell, menu, door }: { publicKey: string; tell: (a: Account) => void; menu: HTMLElement | null; door: HTMLElement | null }) {
  const look = LOOK[useTheme()]
  return <ClerkProvider publishableKey={publicKey} signInUrl="/" signUpUrl="/" appearance={{ variables: { ...look, borderRadius: '12px', fontFamily: "'Anek Latin', system-ui, sans-serif" } }} telemetry={false} afterSignOutUrl="/" signInFallbackRedirectUrl={HOME} signUpFallbackRedirectUrl={HOME}><Bridge tell={tell} menu={menu} door={door} /></ClerkProvider>
}

/** Passes on who is signed in, and puts Clerk's own pieces where the page has room for them. */
function Bridge({ tell, menu, door }: { tell: (a: Account) => void; menu: HTMLElement | null; door: HTMLElement | null }) {
  const clerk = useClerk()
  const { isLoaded, isSignedIn, user } = useUser()
  const [late, setLate] = useState(false)
  // A blocked or slow sign-in service must not lock anyone out of the demo.
  useEffect(() => { if (isLoaded) return; const t = setTimeout(() => setLate(true), 8000); return () => clearTimeout(t) }, [isLoaded])
  const id = isSignedIn ? user.id : '', name = (isSignedIn && user.firstName) || ''
  useEffect(() => {
    tell({ state: isLoaded ? (id ? 'in' : 'out') : late ? 'failed' : 'loading', id, name, signIn: () => clerk.openSignIn({}), signUp: () => clerk.openSignUp({}) })
  }, [clerk, isLoaded, id, name, late, tell])
  return <>
    {id && menu && createPortal(<UserButton />, menu)}
    {!id && door && returning() && createPortal(<SignIn routing="hash" withSignUp />, door)}
  </>
}
