import { usersRouter } from './users'
import { spacesRouter } from './spaces'
import { membersRouter } from './members'
import { connectionRouter } from './connection'
import { traefikRouter } from './traefik'

export const adminRouter = {
    users: usersRouter,
    spaces: spacesRouter,
    members: membersRouter,
    connection: connectionRouter,
    traefik: traefikRouter,
}

export type AdminRouter = typeof adminRouter
