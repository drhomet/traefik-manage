import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { useState } from 'react'
import { authClient } from '@traefik-manage/auth/client'

import { orpc } from '@/lib/orpc'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'

export const Route = createFileRoute('/_dashboard/dashboard/invitations')({
  ssr: 'data-only',
  beforeLoad: async ({ context }) => {
    if (typeof document !== 'undefined') {
      return
    }
    await context.queryClient.ensureQueryData(
      orpc.members.listMyInvitations.queryOptions(),
    )
  },
  component: InvitationsPage,
})

function InvitationsPage() {
  const [processingInvitationId, setProcessingInvitationId] = useState<
    string | null
  >(null)
  const [processingAction, setProcessingAction] = useState<
    'accept' | 'reject' | null
  >(null)
  const queryClient = useQueryClient()
  const { data: session, isPending: isSessionPending } = authClient.useSession()

  const { data, isPending } = useQuery({
    ...orpc.members.listMyInvitations.queryOptions(),
    enabled: !isSessionPending && Boolean(session?.user?.id),
    staleTime: 0,
    refetchOnMount: 'always',
  })

  const acceptMutation = useMutation(
    orpc.members.acceptInvitation.mutationOptions({
      onSuccess: () => {
        toast.success('Invitation accepted')
        queryClient.invalidateQueries()
      },
      onError: (error) => {
        toast.error(error.message)
      },
    }),
  )

  const rejectMutation = useMutation(
    orpc.members.rejectInvitation.mutationOptions({
      onSuccess: () => {
        toast.success('Invitation declined')
        queryClient.invalidateQueries()
      },
      onError: (error) => {
        toast.error(error.message)
      },
    }),
  )

  const invitations = data?.invitations ?? []
  const invitationCount = data?.count ?? 0

  const handleAccept = async (invitationId: string) => {
    setProcessingInvitationId(invitationId)
    setProcessingAction('accept')
    try {
      await acceptMutation.mutateAsync({ invitationId })
    } finally {
      setProcessingInvitationId(null)
      setProcessingAction(null)
    }
  }

  const handleReject = async (invitationId: string) => {
    setProcessingInvitationId(invitationId)
    setProcessingAction('reject')
    try {
      await rejectMutation.mutateAsync({ invitationId })
    } finally {
      setProcessingInvitationId(null)
      setProcessingAction(null)
    }
  }

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Pending Invitations</CardTitle>
          <CardDescription>Organizations you've been invited to join</CardDescription>
        </CardHeader>
        <CardContent>
          {isSessionPending || isPending ? (
            <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
              <Spinner />
              <span>Loading invitations...</span>
            </div>
          ) : invitationCount === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              No pending invitations
            </div>
          ) : (
            <div className="space-y-4">
              {invitations.map((invitation: any) => {
                const isRowPending = processingInvitationId === invitation.id
                const isAcceptPending =
                  isRowPending && processingAction === 'accept'
                const isRejectPending =
                  isRowPending && processingAction === 'reject'

                return (
                  <div
                    key={invitation.id}
                    className="flex items-center justify-between rounded-lg border p-4"
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold">
                        {invitation.organization?.name ?? invitation.organizationName}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Role: <Badge variant="secondary">{invitation.role}</Badge>{' '}
                        <Badge variant="outline">{invitation.status}</Badge>
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Invited by:{' '}
                        {invitation.inviter?.name ||
                          invitation.inviter?.email ||
                          invitation.inviterId ||
                          'Unknown'}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Expires: {new Date(invitation.expiresAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleAccept(invitation.id)}
                        disabled={isRowPending}
                      >
                        <CheckIcon className="mr-1 h-4 w-4" />
                        {isAcceptPending ? 'Accepting...' : 'Accept'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReject(invitation.id)}
                        disabled={isRowPending}
                      >
                        <XIcon className="mr-1 h-4 w-4" />
                        {isRejectPending ? 'Declining...' : 'Decline'}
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
