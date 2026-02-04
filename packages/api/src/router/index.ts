import { usersRouter } from './users'
import { spacesRouter } from './spaces'
import { membersRouter } from './members'

export const adminRouter = {
    users: usersRouter,
    spaces: spacesRouter,
    members: membersRouter,
}

export type AdminRouter = typeof adminRouter
