import { createRouterClient } from '@orpc/server'
import type { RouterClient } from '@orpc/server'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/fetch'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { createIsomorphicFn } from '@tanstack/react-start'
import { createTanstackQueryUtils } from '@orpc/tanstack-query'
import { adminRouter, type AdminRouter } from '@traefik-manage/api'

// Create isomorphic client that works on both server and client
const getAdminClient = createIsomorphicFn()
    .server(() =>
        createRouterClient(adminRouter, {
            context: async () => ({
                headers: getRequestHeaders(),
            }),
        })
    )
    .client((): RouterClient<AdminRouter> => {
        const link = new RPCLink({
            url: `${window.location.origin}/api/rpc`,
        })

        return createORPCClient(link)
    })

export const adminClient: RouterClient<AdminRouter> = getAdminClient()

export const adminQueryUtils = createTanstackQueryUtils(adminClient)
