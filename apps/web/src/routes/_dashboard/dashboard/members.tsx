import { useMemo } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { authClient } from '@traefik-manage/auth/client'
import { orpc } from '@/lib/orpc'
import { DataTable } from '@/components/new-data-table/data-table'
import { Card, CardContent } from '@/components/ui/card'
import { InviteMemberDialog, membersColumns } from '@/components/members'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

export const Route = createFileRoute('/_dashboard/dashboard/members')({
  ssr: 'data-only',
  validateSearch: (search: Record<string, unknown>) => ({
    page: Number(search.page) || 1,
    limit: Number(search.limit) || 10,
  }),
  beforeLoad: async ({ context, search }) => {
    if (typeof document !== 'undefined') {
      return
    }
    await context.queryClient.ensureQueryData(
      orpc.members.listByActiveOrg.queryOptions({
        input: {
          page: search.page,
          limit: search.limit,
        },
      }),
    )
  },
  component: MembersPage,
})

function MembersPage() {
  const { data: session } = authClient.useSession()
  const { page, limit } = Route.useSearch()
  const navigate = Route.useNavigate()

  const { data, isPending } = useQuery(
    orpc.members.listByActiveOrg.queryOptions({
      input: {
        page,
        limit,
      },
      placeholderData: keepPreviousData,
    }),
  )

  // Re-sort within page: owner > admin > member, current user first within same role
  const members = useMemo(() => {
    const raw = (data?.members || []).map((item) => ({
      ...item,
      user: {
        ...item.user,
        image: item.user.image ?? undefined,
      },
    }))
    const rolePriority: Record<string, number> = {
      owner: 0,
      admin: 1,
      member: 2,
    }
    return [...raw].sort((a, b) => {
      const ra = rolePriority[a.role] ?? 3
      const rb = rolePriority[b.role] ?? 3
      if (ra !== rb) return ra - rb
      // Within same role, current user first
      if (session?.user.id) {
        if (a.userId === session.user.id) return -1
        if (b.userId === session.user.id) return 1
      }
      return 0
    })
  }, [data?.members, session?.user.id])

  const pageCount = data?.pagination?.totalPages || 0

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Members</h1>
          <p className="text-muted-foreground">
            Manage members and their roles in your organization.
          </p>
        </div>
        <InviteMemberDialog />
      </div>

      <Card>
        <CardContent className="p-0">
          <DataTable
            columns={membersColumns}
            data={members}
            pageCount={pageCount}
            rowClassName={(row) =>
              row.userId === session?.user.id ? 'bg-muted' : undefined
            }
            pagination={{
              pageIndex: page - 1,
              pageSize: limit,
            }}
            onPaginationChange={(pagination) => {
              navigate({
                search: {
                  page: pagination.pageIndex + 1,
                  limit: pagination.pageSize,
                },
                replace: true,
              })
            }}
            isLoading={isPending}
          />
        </CardContent>
      </Card>
    </div>
  )
}
