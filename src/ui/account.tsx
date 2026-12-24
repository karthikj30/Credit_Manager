import { createContext, lazy, Suspense, useContext, useEffect, useState, type ReactNode } from 'react'

export interface Account {
  /** `off`: this copy of the site has no sign-in. `failed`: the sign-in service did not answer. */
  state: 'off' | 'loading' | 'out' | 'in' | 'failed'
  id: string
  name: string
  signIn: () => void
  signUp: () => void
}
const none = () => {}
const OFF: Account = { state: 'off', id: '', name: '', signIn: none, signUp: none }
const AccountContext = createContext<Account & { /** Where the round account button goes. */ menu: (e: HTMLElement | null) => void; /** Where the last step of signing in goes. */ door: (e: HTMLElement | null) => void }>({ ...OFF, menu: none, door: none })
export const useAccount = () => useContext(AccountContext)

/** Clerk's own steps live at addresses like `#/sso-callback`, where Google sends people back to. */
export const returning = () => location.hash.startsWith('#/')

/** Sign-in is only downloaded when the site was built with a key for it. */
const KEY: string | undefined = import.meta.env.MODE === 'single' ? undefined : import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
const Clerk = KEY ? lazy(() => import('./clerk')) : null

/** The page shows at once. Sign-in loads beside it and reports back, so nobody waits for it on a blank screen. */
export function WithAccount({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account>(Clerk ? { ...OFF, state: 'loading' } : OFF)
  const [menu, setMenu] = useState<HTMLElement | null>(null)
  const [door, setDoor] = useState<HTMLElement | null>(null)
  /** A press before sign-in has loaded is kept, and answered as soon as it has. */
  const [wanted, setWanted] = useState<'signIn' | 'signUp' | null>(null)
  useEffect(() => { if (wanted && account.state !== 'loading') { setWanted(null); if (account.state === 'out') account[wanted]() } }, [wanted, account])
  const shown = account.state === 'loading' ? { ...account, signIn: () => setWanted('signIn'), signUp: () => setWanted('signUp') } : account
  return <>
    <AccountContext value={{ ...shown, menu: setMenu, door: setDoor }}>{children}</AccountContext>
    {Clerk && <Suspense fallback={null}><Clerk publicKey={KEY!} tell={setAccount} menu={menu} door={door} /></Suspense>}
  </>
}

/** "KARTHIK" and "karthik" both become "Karthik". Anything after the first word is left out. */
export function firstName(raw: string): string {
  const word = raw.trim().split(/[\s_.\d]+/)[0] ?? ''
  return word && (word === word.toUpperCase() || word === word.toLowerCase()) ? word.charAt(0).toLocaleUpperCase('en-IN') + word.slice(1).toLocaleLowerCase('en-IN') : word
}
