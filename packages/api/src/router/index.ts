import { usersRouter } from './users'
import { spacesRouter } from './spaces'
import { membersRouter } from './members'
import { playbooksRouter } from './playbooks'

export const adminRouter = {
    users: usersRouter,
    spaces: spacesRouter,
    members: membersRouter,
    playbooks: playbooksRouter,
}

export type AdminRouter = typeof adminRouter
