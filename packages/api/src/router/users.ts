import { z } from 'zod'
import { protectedProcedure } from '../orpc'

import { auth } from '@traefik-manage/auth/server'

// List users with pagination and search
const list = protectedProcedure
    .input(
        z.object({
            page: z.number().min(1).default(1),
            limit: z.number().min(1).max(100).default(10),
            search: z.string().optional(),
            sortBy: z.enum(['name', 'email', 'createdAt']).default('createdAt'),
            sortOrder: z.enum(['asc', 'desc']).default('desc'),
        })
    )
    .handler(async ({ input, context }) => {
        const offset = (input.page - 1) * input.limit

        // Use Better Auth Admin API to list users
        const { users, total } = await auth.api.listUsers({
            headers: context.headers,
            query: {
                limit: input.limit,
                offset,
            }
        })

        return {
            users,
            pagination: {
                page: input.page,
                limit: input.limit,
                totalCount: total,
                totalPages: Math.ceil(total / input.limit),
            },
        }
    })

// Get single user by ID
const getById = protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .handler(async ({ input, context }) => {
        const { users } = await auth.api.listUsers({
            headers: context.headers,
            query: {
                limit: 1,
                offset: 0,
                filterField: 'id',
                filterValue: input.id,
                filterOperator: 'eq',
            }
        })
        const result = users[0]

        if (!result) {
            throw new Error('User not found')
        }

        return result
    })

const create = protectedProcedure
    .input(
        z.object({
            name: z.string().min(1),
            email: z.email(),
            password: z.string().min(8),
        })
    )
    .handler(async ({ input, context }) => {
        const user = await auth.api.signUpEmail({
            body: {
                name: input.name,
                email: input.email,
                password: input.password,
            }
        })

        return user
    })

const update = protectedProcedure
    .input(
        z.object({
            id: z.uuid(),
            name: z.string().min(1).optional(),
            email: z.email().optional(),
            image: z.url().nullable().optional(),
            emailVerified: z.boolean().optional(),
        })
    )
    .handler(async ({ input, context }) => {
        // Authorization check - only self-update via this procedure or add admin check
        if (context.user.id !== input.id) {
            throw new Error('Unauthorized')
        }

        const result = await auth.api.updateUser({
            headers: context.headers,
            body: {
                name: input.name,
                image: input.image ?? undefined,
            }
        })

        return result as (typeof result & { role: 'owner' | 'admin' | 'member' })
    })

// Delete user
const remove = protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .handler(async ({ input, context }) => {
        // 
        // Authorization check
        if (context.user.id !== input.id) {
            throw new Error('Unauthorized')
        }

        await auth.api.removeUser({
            headers: context.headers,
            body: {
                userId: input.id,
            }
        })

        return { success: true, id: input.id }
    })

export const usersRouter = {
    list,
    getById,
    create,
    update,
    remove,
}
