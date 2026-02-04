import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import { adminQueryUtils } from '@/lib/admin-client'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DataTable,
  DataTableColumnHeader,
  DataTableRowActions,
  createDeleteAction,
} from '@/components/data-table'
import { HugeiconsIcon } from '@hugeicons/react'
import { Add01Icon, ArrowLeft02Icon } from '@hugeicons/core-free-icons'

export const Route = createFileRoute('/old-dashboard/admin/spaces/$spaceId/members')({
  component: SpaceMembersPage,
})

interface Member {
  id: string
  userId: string
  userName: string
  userEmail: string
  userImage: string | null
  role: string
  createdAt: Date
}

function SpaceMembersPage() {
  const { spaceId } = Route.useParams()
  const [page, setPage] = useState(1)
  const [deleteMember, setDeleteMember] = useState<Member | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedRole, setSelectedRole] = useState<'owner' | 'admin' | 'member'>('member')

  const { data: spaceData } = useQuery(
    adminQueryUtils.spaces.getById.queryOptions({
      input: { id: spaceId },
    })
  )

  const { data, isLoading, refetch } = useQuery(
    adminQueryUtils.members.listBySpace.queryOptions({
      input: { spaceId, page, limit: 10 },
    })
  )

  const { data: allUsers } = useQuery(
    adminQueryUtils.users.list.queryOptions({
      input: { page: 1, limit: 100 },
    })
  )

  const deleteMutation = useMutation(
    adminQueryUtils.members.remove.mutationOptions({
      onSuccess: () => {
        refetch()
        setDeleteMember(null)
      },
    })
  )

  const updateRoleMutation = useMutation(
    adminQueryUtils.members.updateRole.mutationOptions({
      onSuccess: () => {
        refetch()
      },
    })
  )

  const createMutation = useMutation(
    adminQueryUtils.members.create.mutationOptions({
      onSuccess: () => {
        refetch()
        setCreateOpen(false)
        setSelectedUserId('')
        setSelectedRole('member')
      },
    })
  )

  const columns: ColumnDef<Member>[] = [
    {
      accessorKey: 'userName',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Member" />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            <AvatarImage src={row.original.userImage ?? undefined} alt={row.original.userName} />
            <AvatarFallback>
              {row.original.userName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div>
            <span className="font-medium">{row.original.userName}</span>
            <p className="text-sm text-muted-foreground">{row.original.userEmail}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'role',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Role" />
      ),
      cell: ({ row }) => (
        <Select
          value={row.original.role}
          onValueChange={(value) => {
            if (value) {
              updateRoleMutation.mutate({ id: row.original.id, role: value as 'owner' | 'admin' | 'member' })
            }
          }}
        >
          <SelectTrigger className="w-[120px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="owner">Owner</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="member">Member</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Joined" />
      ),
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.createdAt instanceof Date 
            ? row.original.createdAt.toLocaleDateString()
            : new Date(row.original.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <DataTableRowActions
          row={row.original}
          actions={[createDeleteAction<Member>((member) => setDeleteMember(member))]}
        />
      ),
    },
  ]

  return (
    <>
      <div className="mb-4">
        <Link
          to="/old-dashboard/admin/spaces"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <HugeiconsIcon icon={ArrowLeft02Icon} className="size-4" />
          Back to Spaces
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={data?.members ?? []}
        isLoading={isLoading}
        title={`${spaceData?.name ?? 'Space'} Members`}
        description="Manage members and their roles"
        pagination={data?.pagination}
        onPaginationChange={setPage}
        emptyMessage="No members in this space."
        headerActions={
          <Sheet open={createOpen} onOpenChange={setCreateOpen}>
            <SheetTrigger className="focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium outline-none transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 h-9 px-4 py-2">
              <HugeiconsIcon icon={Add01Icon} data-icon="inline-start" />
              Add Member
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Add Member</SheetTitle>
                <SheetDescription>Add a user to this space</SheetDescription>
              </SheetHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!selectedUserId) return
                  createMutation.mutate({
                    userId: selectedUserId,
                    spaceId,
                    role: selectedRole,
                  })
                }}
                className="mt-4 space-y-4"
              >
                <div className="space-y-2">
                  <label className="text-sm font-medium">User</label>
                  <Select value={selectedUserId} onValueChange={(v) => v && setSelectedUserId(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a user" />
                    </SelectTrigger>
                    <SelectContent>
                      {allUsers?.users.map((user: any) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.name} ({user.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Role</label>
                  <Select value={selectedRole} onValueChange={(v: any) => setSelectedRole(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="member">Member</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="owner">Owner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={createMutation.isPending || !selectedUserId}
                >
                  {createMutation.isPending ? 'Adding...' : 'Add Member'}
                </Button>
              </form>
            </SheetContent>
          </Sheet>
        }
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteMember} onOpenChange={() => setDeleteMember(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove <strong>{deleteMember?.userName}</strong> from this
              space?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMember && deleteMutation.mutate({ id: deleteMember.id })}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
