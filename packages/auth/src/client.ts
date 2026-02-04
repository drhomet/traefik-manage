import { createAuthClient } from 'better-auth/react'
import { organizationClient, adminClient } from 'better-auth/client/plugins'
import { ac, admin, member, owner } from './permissions'

export const authClient = createAuthClient({
  plugins: [
    adminClient(),
    organizationClient({
      // AC and roles for Access control and need to be identical to server
      ac,
      roles: {
        owner,
        admin,
        member,
      },
    }),
  ],
})
