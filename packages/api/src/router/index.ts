import { usersRouter } from './users'
import { spacesRouter } from './spaces'
import { membersRouter } from './members'
import { connectionRouter } from './connection'
import { traefikRouter } from './traefik'
import { daemonRouter } from './daemon'

export const adminRouter = {
    users: usersRouter,
    spaces: spacesRouter,
    members: membersRouter,
    connection: connectionRouter,
    traefik: traefikRouter,
    daemon: daemonRouter,
}

export type AdminRouter = typeof adminRouter
