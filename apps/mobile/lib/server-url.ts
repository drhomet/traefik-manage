import Constants from 'expo-constants'
import { Platform } from 'react-native'

const explicitServerUrl =
  process.env.EXPO_PUBLIC_SERVER_URL ??
  process.env.EXPO_PUBLIC_BETTER_AUTH_URL ??
  process.env.EXPO_PUBLIC_CONVEX_SITE_URL ??
  ''

const hostFromExpo = Constants.expoConfig?.hostUri?.split(':')[0]

const localServerUrl =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:3001'
    : `http://${hostFromExpo ?? 'localhost'}:3001`

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '')

export const SERVER_URL = trimTrailingSlash(explicitServerUrl || localServerUrl)
