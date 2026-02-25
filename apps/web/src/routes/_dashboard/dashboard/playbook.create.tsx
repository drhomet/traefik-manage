import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { authClient } from '@quiz-hustlers/auth/client'
import { orpc } from '@/lib/orpc'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'

const isForbiddenError = (error: unknown) =>
  error instanceof Error && error.message.toLowerCase().includes('permission')
const isUnauthenticatedError = (error: unknown) =>
  error instanceof Error && error.message.toLowerCase().includes('authentication')

export const Route = createFileRoute('/_dashboard/dashboard/playbook/create')({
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
      const organizationId = activeOrgData.members?.[0]?.organizationId ?? null
      if (!organizationId) {
        return {
          authorized: false,
          message: 'You are not authorized.',
          organizationId: null,
        }
      }

      await context.queryClient.ensureQueryData(
        orpc.playbooks.canCreate.queryOptions({
          input: { organizationId },
        }),
      )

      return {
        authorized: true,
        message: null,
        organizationId,
      }
    } catch (error) {
      if (isForbiddenError(error) || isUnauthenticatedError(error)) {
        return {
          authorized: false,
          message: 'You are not authorized.',
          organizationId: null,
        }
      }
      throw error
    }
  },
  component: CreatePlaybookPage,
})

function CreatePlaybookPage() {
  const mountedAtRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : Date.now(),
  )
  const requestStartedAtRef = useRef<number>(mountedAtRef.current)
  const firstPermissionLogRef = useRef(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const routeContext = Route.useRouteContext() as {
    authorized?: boolean
    message?: string | null
    organizationId?: string | null
  }
  const activeOrganizationIdFromSession =
    (session as { session?: { activeOrganizationId?: string | null } } | undefined)?.session
      ?.activeOrganizationId ?? null
  const createPlaybook = useMutation(orpc.playbooks.create.mutationOptions())
  const activeOrgQuery = useQuery(
    orpc.members.listByActiveOrg.queryOptions({
      input: { page: 1, limit: 1 },
    }),
  )
  const activeOrganizationIdFromBackend = activeOrgQuery.data?.members?.[0]?.organizationId ?? null
  const organizationId =
    routeContext.organizationId ?? activeOrganizationIdFromSession ?? activeOrganizationIdFromBackend

  const canCreateQuery = useQuery({
    ...orpc.playbooks.canCreate.queryOptions({
      input: { organizationId: organizationId ?? '' },
    }),
    enabled: Boolean(organizationId),
    retry: false,
  })

  useEffect(() => {
    requestStartedAtRef.current =
      typeof performance !== 'undefined' ? performance.now() : Date.now()
  }, [organizationId])

  useEffect(() => {
    if (firstPermissionLogRef.current) return
    if (activeOrgQuery.isLoading && !activeOrgQuery.data) return
    if (!organizationId) return
    if (canCreateQuery.isPending) return

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    firstPermissionLogRef.current = true

    if (canCreateQuery.error) {
      console.log('[playbook/create] permission resolved', {
        status: 'error',
        mountToPermissionMs: Math.round(now - mountedAtRef.current),
        requestDurationMs: Math.round(now - requestStartedAtRef.current),
        error: canCreateQuery.error.message,
      })
      return
    }

    console.log('[playbook/create] permission resolved', {
      status: canCreateQuery.data?.allowed ? 'allowed' : 'unknown',
      mountToPermissionMs: Math.round(now - mountedAtRef.current),
      requestDurationMs: Math.round(now - requestStartedAtRef.current),
      backendTimingMs: canCreateQuery.data?.timingMs ?? null,
      hydratedFromBeforeLoad: routeContext.authorized === true,
      organizationIdSource: routeContext.organizationId
        ? 'beforeLoad'
        : activeOrganizationIdFromSession
          ? 'session'
          : 'backend',
    })
  }, [
    canCreateQuery.error,
    canCreateQuery.isPending,
    canCreateQuery.data?.allowed,
    canCreateQuery.data?.timingMs,
    activeOrgQuery.isLoading,
    activeOrgQuery.data,
    activeOrganizationIdFromSession,
    organizationId,
    routeContext.authorized,
    routeContext.organizationId,
  ])

  if (routeContext.authorized === false) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Create Playbook</CardTitle>
            <CardDescription>{routeContext.message ?? 'You are not authorized.'}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (canCreateQuery.error && isForbiddenError(canCreateQuery.error)) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Create Playbook</CardTitle>
            <CardDescription>You are not authorized.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const isResolvingActiveOrg =
    (isSessionPending && !activeOrganizationIdFromSession) ||
    (activeOrgQuery.isLoading && !activeOrgQuery.data && !activeOrganizationIdFromSession)
  if (isResolvingActiveOrg || canCreateQuery.isPending) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Create Playbook</CardTitle>
            <CardDescription className="inline-flex items-center gap-2">
              <Spinner />
              {isResolvingActiveOrg ? 'Resolving active organization...' : 'Checking permissions...'}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const handleCreate = async () => {
    if (!organizationId || !title.trim()) return

    setIsSubmitting(true)
    try {
      await createPlaybook.mutateAsync({
        organizationId,
        title: title.trim(),
        description: description.trim() || undefined,
      })
      toast.success('Playbook created')
      setTitle('')
      setDescription('')
    } catch (error) {
      if (isForbiddenError(error)) {
        toast.error('You are not authorized.')
      } else {
        toast.error(error instanceof Error ? error.message : 'Failed to create playbook')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Create Playbook</CardTitle>
          <CardDescription>Only authorized roles can create playbooks.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            placeholder="Playbook title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Button onClick={handleCreate} disabled={isSubmitting || !title.trim()}>
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Spinner />
                Creating...
              </span>
            ) : (
              'Create'
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
