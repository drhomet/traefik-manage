import { z } from 'zod'
import { protectedProcedure } from '../orpc'
import { todos } from '@quiz-hustlers/db/schema'
import { eq, and, desc } from 'drizzle-orm'

const list = protectedProcedure
  .handler(async ({ context }) => {
    const userTodos = await context.db
      .select()
      .from(todos)
      .where(eq(todos.userId, context.user.id))
      .orderBy(desc(todos.createdAt))

    return userTodos
  })

const create = protectedProcedure
  .input(
    z.object({
      text: z.string().min(1),
    })
  )
  .handler(async ({ input, context }) => {
    const [newTodo] = await context.db
      .insert(todos)
      .values({
        text: input.text,
        isCompleted: false,
        userId: context.user.id,
      })
      .returning()

    return newTodo
  })

const toggle = protectedProcedure
  .input(
    z.object({
      id: z.string().uuid(),
    })
  )
  .handler(async ({ input, context }) => {
    const todo = await context.db.query.todos.findFirst({
      where: and(eq(todos.id, input.id), eq(todos.userId, context.user.id)),
    })

    if (!todo) {
      throw new Error('Todo not found')
    }

    const [updated] = await context.db
      .update(todos)
      .set({
        isCompleted: !todo.isCompleted,
        updatedAt: new Date(),
      })
      .where(eq(todos.id, input.id))
      .returning()

    return updated
  })

const remove = protectedProcedure
  .input(
    z.object({
      id: z.string().uuid(),
    })
  )
  .handler(async ({ input, context }) => {
    await context.db.delete(todos).where(
      and(eq(todos.id, input.id), eq(todos.userId, context.user.id))
    )

    return { success: true, id: input.id }
  })

export const todosRouter = {
  list,
  create,
  toggle,
  remove,
}
