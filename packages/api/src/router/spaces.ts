import { z } from 'zod'
import { protectedProcedure, orgMiddleware } from '../orpc'
import { space, member, user, eq, like, desc, asc, count } from '@traefik-manage/db'
import { auth } from '@traefik-manage/auth/server'

// List spaces with pagination and search
const list = protectedProcedure
    .input(
        z.object({
            page: z.number().min(1).default(1),
            limit: z.number().min(1).max(100).default(10),
            search: z.string().optional(),
            sortBy: z.enum(['name', 'slug', 'createdAt']).default('createdAt'),
            sortOrder: z.enum(['asc', 'desc']).default('desc'),
        })
    )
    .handler(async ({ input, context }) => {
        const offset = (input.page - 1) * input.limit

        // Use Better Auth to list organizations
        const organizations = await auth.api.listOrganizations({
            headers: context.headers,
            query: {
                limit: input.limit,
                offset,
            }
        })

        return {
            spaces: organizations,
            pagination: {
                page: input.page,
                limit: input.limit,
                totalCount: organizations.length, // Better Auth's standard list doesn't return total unless using advanced options
                totalPages: Math.ceil(organizations.length / input.limit),
            },
        }
    })

// Get single space by ID with members
const getById = protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .use(orgMiddleware, (input: { id: string }) => ({ organizationId: input.id }))
    .handler(async ({ input, context }) => {
        // Use Better Auth to get a single organization
        const organization = await auth.api.getFullOrganization({
            headers: context.headers,
            query: {
                organizationId: input.id
            }
        })

        if (!organization) {
            throw new Error('Organization not found')
        }

        return organization
    })

// Create space (Using Auth API)
const create = protectedProcedure
    .input(
        z.object({
            name: z.string().min(1),
            slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens only'),
            logo: z.url().optional(),
            metadata: z.string().optional(),
        })
    )
    .handler(async ({ input, context }) => {
        // @ts-ignore
        const result = await auth.api.createOrganization({
            body: {
                name: input.name,
                slug: input.slug,
                logo: input.logo ?? undefined,
                metadata: input.metadata ? JSON.parse(input.metadata) : undefined
            },
            headers: context.headers
        })

        if (!result) throw new Error('Failed to create organization')

        return result
    })

// Update space (Using Auth API)
const update = protectedProcedure
    .input(
        z.object({
            id: z.uuid(),
            name: z.string().min(1).optional(),
            slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens only').optional(),
            logo: z.url().nullable().optional(),
            metadata: z.string().nullable().optional(),
        })
    )
    .handler(async ({ input, context }) => {
        const { id, ...updateData } = input

        // @ts-ignore
        const result = await auth.api.updateOrganization({
            body: {
                organizationId: id,
                data: {
                    name: updateData.name,
                    slug: updateData.slug,
                    logo: updateData.logo ?? undefined, // Convert null to undefined if null is passed
                    metadata: updateData.metadata ? JSON.parse(updateData.metadata) : undefined
                }
            },
            headers: context.headers
        })

        return result
    })

// Delete space (Using Auth API)
const remove = protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .handler(async ({ input, context }) => {
        // @ts-ignore
        const result = await auth.api.deleteOrganization({
            body: {
                organizationId: input.id
            },
            headers: context.headers
        })

        return { success: true, id: input.id }
    })

export const spacesRouter = {
    list,
    getById,
    create,
    update,
    remove,
}
