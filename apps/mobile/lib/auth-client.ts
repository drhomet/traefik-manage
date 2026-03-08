import { createAuthClient } from 'better-auth/react'
import { expoClient } from '@better-auth/expo/client'
import { organizationClient } from 'better-auth/client/plugins'
import * as SecureStore from 'expo-secure-store'
import Constants from 'expo-constants'
import { SERVER_URL } from './server-url'

export const AUTH_STORAGE_PREFIX = 'mobile'

export const authClient = createAuthClient({
  baseURL: SERVER_URL,
  plugins: [
    expoClient({
      scheme: (Constants.expoConfig?.scheme as string) ?? 'mobile',
      storagePrefix: AUTH_STORAGE_PREFIX,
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
