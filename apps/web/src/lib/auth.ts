import { redirect } from '@tanstack/react-router'
import { createMiddleware } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { auth } from '@traefik-manage/auth/server'

export const authMiddleware = createMiddleware().server(
    async ({ next }) => {
        const headers = getRequestHeaders()
        const session = await auth.api.getSession({ headers })
        if (!session) {
            throw redirect({ to: '/auth/sign-in' })
        }
        return await next()
    }
)

export const redirectIfAuthenticated = createMiddleware().server(
    async ({ next }) => {
        const headers = getRequestHeaders()
        const session = await auth.api.getSession({ headers })
        if (session) {
            throw redirect({ to: '/dashboard' })
        }
        return await next()
    }
)
