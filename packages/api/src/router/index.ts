import { usersRouter } from './users'
import { spacesRouter } from './spaces'
import { membersRouter } from './members'
import { todosRouter } from './todos'

export const adminRouter = {
    users: usersRouter,
    spaces: spacesRouter,
    members: membersRouter,
    todos: todosRouter,
}

export type AdminRouter = typeof adminRouter
