import { RPCHandler } from '@orpc/server/fetch'
import { createFileRoute } from '@tanstack/react-router'
import { adminRouter } from '@traefik-manage/api'
import { getRequestHeaders } from '@tanstack/react-start/server'

const handler = new RPCHandler(adminRouter)

export const Route = createFileRoute('/api/rpc/$')({
  server: {
    handlers: {
      ANY: async ({ request }) => {
        const { response } = await handler.handle(request, {
          prefix: '/api/rpc',
          context: {
            headers: getRequestHeaders(),
          },
        })

        return response ?? new Response('Not Found', { status: 404 })
      },
    },
  },
})
