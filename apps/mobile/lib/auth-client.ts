import { createAuthClient } from 'better-auth/react'
import { expoClient } from '@better-auth/expo/client'
import { organizationClient } from 'better-auth/client/plugins'
import { convexClient } from '@convex-dev/better-auth/client/plugins'
import * as SecureStore from 'expo-secure-store'
import Constants from 'expo-constants'

// Get the Convex site URL from environment
const CONVEX_SITE_URL = process.env.EXPO_PUBLIC_CONVEX_SITE_URL ?? ''

export const authClient = createAuthClient({
  baseURL: CONVEX_SITE_URL,
  plugins: [
    convexClient(),
    expoClient({
      scheme: (Constants.expoConfig?.scheme as string) ?? 'mobile',
      storagePrefix: 'mobile',
      storage: SecureStore,
    }),
    organizationClient(),
  ],
})

// Export useful hooks
export const {
  useSession,
  useListOrganizations,
  useActiveOrganization,
} = authClient
