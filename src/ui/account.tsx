import { createContext, lazy, Suspense, useContext, type ReactNode } from 'react'

export interface Account {
  /** `off`: this copy of the site has no sign-in. `failed`: the sign-in service did not answer. */
  state: 'off' | 'loading' | 'out' | 'in' | 'failed'
  id: string
  name: string
  signIn: () => void
  signUp: () => void
  /** The round button that opens the account. */
  menu: ReactNode
}
const none = () => {}
export const OFF: Account = { state: 'off', id: '', name: '', signIn: none, signUp: none, menu: null }
export const AccountContext = createContext<Account>(OFF)
export const useAccount = () => useContext(AccountContext)

/** Sign-in is only downloaded when the site was built with a key for it. */
const KEY: string | undefined = import.meta.env.MODE === 'single' ? undefined : import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
const WithClerk = KEY ? lazy(() => import('./clerk')) : null

export const WithAccount = ({ children }: { children: ReactNode }) =>
  WithClerk ? <Suspense fallback={null}><WithClerk publicKey={KEY!}>{children}</WithClerk></Suspense> : <>{children}</>
