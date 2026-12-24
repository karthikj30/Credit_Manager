import { ClerkProvider, useClerk, UserButton, useUser } from '@clerk/react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AccountContext, type Account } from './account'

const HOME = '/#home'

/** Sign-in by Clerk. It handles the password, codes and Google; this app only learns an id and a first name. */
export default function WithClerk({ publicKey, children }: { publicKey: string; children: ReactNode }) {
  return <ClerkProvider publishableKey={publicKey} telemetry={false} afterSignOutUrl="/" signInFallbackRedirectUrl={HOME} signUpFallbackRedirectUrl={HOME}><Bridge>{children}</Bridge></ClerkProvider>
}

function Bridge({ children }: { children: ReactNode }) {
  const clerk = useClerk()
  const { isLoaded, isSignedIn, user } = useUser()
  const [late, setLate] = useState(false)
  // A blocked or slow sign-in service must not lock anyone out of the demo.
  useEffect(() => { if (isLoaded) return; const t = setTimeout(() => setLate(true), 8000); return () => clearTimeout(t) }, [isLoaded])
  const account = useMemo((): Account => ({
    state: isLoaded ? (isSignedIn ? 'in' : 'out') : late ? 'failed' : 'loading',
    id: isSignedIn ? user.id : '', name: (isSignedIn && user.firstName) || '',
    signIn: () => clerk.openSignIn({}), signUp: () => clerk.openSignUp({}),
    menu: isSignedIn ? <UserButton /> : null,
  }), [clerk, isLoaded, isSignedIn, user, late])
  return <AccountContext value={account}>{children}</AccountContext>
}
