import { betterAuth } from 'better-auth'
import { organization, admin as adminPlugin } from 'better-auth/plugins'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { expo } from '@better-auth/expo'
import { db, member as memberTable, eq } from '@traefik-manage/db'
import { ac, admin, member, owner } from './permissions'

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: 'sqlite' }),
  emailAndPassword: { enabled: true },
  trustedOrigins: ['mobile://'],
  advanced: {
    database: {
      generateId: 'uuid',
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          if (!session.activeOrganizationId) {
            const firstMembership = await db
              .select({ organizationId: memberTable.organizationId })
              .from(memberTable)
              .where(eq(memberTable.userId, session.userId))
              .limit(1)
              .then((rows) => rows[0])

            if (firstMembership) {
              return {
                data: {
                  ...session,
                  activeOrganizationId: firstMembership.organizationId,
                },
              }
            }
          }
          return { data: session }
        },
      },
    },
  },
  plugins: [
    adminPlugin(),
    organization({
      schema: {
        organization: {
          modelName: 'space',
        },
      },
      // AC and roles for Access control.
      ac,
      roles: {
        owner,
        admin,
        member,
      },
    }),
    expo(),
    tanstackStartCookies(), // must be last
  ],
})
