import { getCookie } from '@better-auth/expo/client'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/fetch'
import * as SecureStore from 'expo-secure-store'

import { AUTH_STORAGE_PREFIX } from './auth-client'
import { SERVER_URL } from './server-url'

const AUTH_COOKIE_STORAGE_KEY = `${AUTH_STORAGE_PREFIX}_cookie`

const authenticatedFetch: typeof fetch = async (input, init) => {
  const rawCookies = await SecureStore.getItemAsync(AUTH_COOKIE_STORAGE_KEY)
  const cookie = getCookie(rawCookies ?? '{}')
  const headers = new Headers(init?.headers)

  if (cookie) {
    headers.set('cookie', cookie)
  }

  return fetch(input, {
    ...init,
    credentials: 'omit',
    headers,
  })
}

const link = new RPCLink({
  url: `${SERVER_URL}/api/rpc`,
  fetch: authenticatedFetch,
})

export const orpc = createORPCClient(link) as any
