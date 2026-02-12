import { ConvexReactClient } from 'convex/react'
import { ConvexBetterAuthProvider as Provider } from '@convex-dev/better-auth/react'
import { authClient } from './auth-client'

const CONVEX_URL = process.env.EXPO_PUBLIC_CONVEX_URL ?? ''

const convex = new ConvexReactClient(CONVEX_URL)

export function ConvexBetterAuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider client={convex} authClient={authClient}>
      {children}
    </Provider>
  )
}
