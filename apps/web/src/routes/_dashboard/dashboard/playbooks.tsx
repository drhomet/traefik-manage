import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { authClient } from '@quiz-hustlers/auth/client'
import { orpc } from '@/lib/orpc'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'

const isForbiddenError = (error: unknown) =>
  error instanceof Error && error.message.toLowerCase().includes('permission')
const isUnauthenticatedError = (error: unknown) =>
  error instanceof Error && error.message.toLowerCase().includes('authentication')

export const Route = createFileRoute('/_dashboard/dashboard/playbooks')({
  ssr: 'data-only',
  beforeLoad: async ({ context }) => {
    if (typeof document !== 'undefined') {
      return
    }

    try {
      const activeOrgData = await context.queryClient.ensureQueryData(
        orpc.members.listByActiveOrg.queryOptions({
          input: { page: 1, limit: 1 },
        }),
      )
      const organizationId = activeOrgData.members?.[0]?.organizationId
      if (!organizationId) {
        return
      }

      await context.queryClient.ensureQueryData(
        orpc.playbooks.listByOrganization.queryOptions({
          input: {
            organizationId,
            includeArchived: true,
          },
        }),
      )
    } catch (error) {
      if (isUnauthenticatedError(error)) {
        throw redirect({ to: '/auth/sign-in' })
      }
      if (isForbiddenError(error)) {
        throw redirect({ to: '/dashboard' })
      }
      throw error
    }
  },
  component: PlaybooksPage,
})

function PlaybooksPage() {
  const [busyId, setBusyId] = useState<string | null>(null)
  const [busyAction, setBusyAction] = useState<'archive' | 'delete' | null>(null)
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const activeOrganizationIdFromSession =
    (session as { session?: { activeOrganizationId?: string | null } } | undefined)?.session
      ?.activeOrganizationId ?? null

  const activeOrgQuery = useQuery(
    orpc.members.listByActiveOrg.queryOptions({
      input: { page: 1, limit: 1 },
    }),
  )
  const activeOrganizationIdFromBackend = activeOrgQuery.data?.members?.[0]?.organizationId ?? null
  const activeOrganizationId = activeOrganizationIdFromSession ?? activeOrganizationIdFromBackend

  const listQuery = useQuery({
    ...orpc.playbooks.listByOrganization.queryOptions({
      input: {
        organizationId: activeOrganizationId ?? '',
        includeArchived: true,
      },
    }),
    enabled: Boolean(activeOrganizationId),
    retry: (failureCount, error) =>
      !isUnauthenticatedError(error) && !isForbiddenError(error) && failureCount < 2,
  })

  const archivePlaybook = useMutation(orpc.playbooks.archive.mutationOptions())
  const removePlaybook = useMutation(orpc.playbooks.remove.mutationOptions())

  const handleArchive = async (playbookId: string) => {
    if (!activeOrganizationId) return
    setBusyAction('archive')
    setBusyId(playbookId)
    try {
      await archivePlaybook.mutateAsync({ organizationId: activeOrganizationId, playbookId })
      toast.success('Playbook archived')
      await listQuery.refetch()
    } catch (error) {
      if (isForbiddenError(error)) {
        toast.error('You do not have permission to archive playbooks')
      } else {
        toast.error(error instanceof Error ? error.message : 'Failed to archive playbook')
      }
    } finally {
      setBusyAction(null)
      setBusyId(null)
    }
  }

  const handleDelete = async (playbookId: string) => {
    if (!activeOrganizationId) return
    setBusyAction('delete')
    setBusyId(playbookId)
    try {
      await removePlaybook.mutateAsync({ organizationId: activeOrganizationId, playbookId })
      toast.success('Playbook deleted')
      await listQuery.refetch()
    } catch (error) {
      if (isForbiddenError(error)) {
        toast.error('You do not have permission to delete playbooks')
      } else {
        toast.error(error instanceof Error ? error.message : 'Failed to delete playbook')
      }
    } finally {
      setBusyAction(null)
      setBusyId(null)
    }
  }

  const isResolvingActiveOrg =
    (isSessionPending && !activeOrganizationIdFromSession) ||
    (activeOrgQuery.isLoading && !activeOrgQuery.data && !activeOrganizationIdFromSession)
  if (isResolvingActiveOrg) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Playbooks</CardTitle>
            <CardDescription className="inline-flex items-center gap-2">
              <Spinner />
              Resolving active organization...
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (!activeOrganizationId) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Playbooks</CardTitle>
            <CardDescription>Select an organization first.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const isLoading = listQuery.isLoading || (listQuery.isFetching && !listQuery.data)
  const items = listQuery.data ?? []

  return (
    <div className="container mx-auto space-y-6 py-8">
      <Card>
        <CardHeader>
          <CardTitle>Playbooks (RBAC Test)</CardTitle>
          <CardDescription>
            Members should be read-only. Admin/Owner should update/delete.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button nativeButton={false} render={<Link to="/dashboard/playbook/create" />}>
            Create Playbook
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Playbooks</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
              <Spinner />
              <span>Loading playbooks...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No playbooks yet.</div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const rowBusy = busyId === item.id
                return (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border p-4">
                    <div>
                      <div className="font-medium">{item.title}</div>
                      <div className="text-sm text-muted-foreground">
                        {item.description || 'No description'}
                      </div>
                      <div className="mt-1">
                        <Badge variant={item.isArchived ? 'outline' : 'secondary'}>
                          {item.isArchived ? 'Archived' : 'Active'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={rowBusy}
                        onClick={() => handleArchive(item.id)}
                      >
                        {rowBusy && busyAction === 'archive' ? 'Archiving...' : 'Archive'}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={rowBusy}
                        onClick={() => handleDelete(item.id)}
                      >
                        {rowBusy && busyAction === 'delete' ? 'Deleting...' : 'Delete'}
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
