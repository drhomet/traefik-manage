import { authClient } from '@traefik-manage/auth/client'

export type Role = 'owner' | 'admin' | 'member'

export function useRole() {
    const { isPending: loadingSession } = authClient.useSession()
    const { data: activeMember, isPending: loadingMember } = authClient.useActiveMember()

    // The role is definitely on the member object if it exists.
    const role = activeMember?.role as Role | undefined

    const isOwner = role === 'owner'
    const isAdmin = role === 'admin' || isOwner

    const canManageOrganization = isOwner || isAdmin
    const canManageBilling = isOwner
    const canManageMembers = isOwner || isAdmin

    const loading = loadingSession || loadingMember

    return {
        role,
        isOwner,
        isAdmin,
        canManageOrganization,
        canManageBilling,
        canManageMembers,
        loading
    }
}
