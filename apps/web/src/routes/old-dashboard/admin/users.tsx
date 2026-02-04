import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import { adminQueryUtils } from '@/lib/admin-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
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
  DataTable,
  DataTableColumnHeader,
  DataTableRowActions,
  createEditAction,
  createDeleteAction,
} from '@/components/data-table'
import { HugeiconsIcon } from '@hugeicons/react'
import { Add01Icon } from '@hugeicons/core-free-icons'

export const Route = createFileRoute('/old-dashboard/admin/users')({
  component: AdminUsersPage,
})

interface User {
  id: string
  name: string
  email: string
  image: string | null
  emailVerified: boolean
  createdAt: Date
  updatedAt: Date
}

function AdminUsersPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [deleteUser, setDeleteUser] = useState<User | null>(null)
  const [editUser, setEditUser] = useState<User | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  const { data, isLoading, refetch } = useQuery(
    adminQueryUtils.users.list.queryOptions({
      input: { page, limit: 10, search: search || undefined },
    })
  )

  const deleteMutation = useMutation(
    adminQueryUtils.users.remove.mutationOptions({
      onSuccess: () => {
        refetch()
        setDeleteUser(null)
      },
    })
  )

  const updateMutation = useMutation(
    adminQueryUtils.users.update.mutationOptions({
      onSuccess: () => {
        refetch()
        setEditUser(null)
      },
    })
  )

  const createMutation = useMutation(
    adminQueryUtils.users.create.mutationOptions({
      onSuccess: () => {
        refetch()
        setCreateOpen(false)
      },
    })
  )

  const columns: ColumnDef<User>[] = [
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Name" />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            <AvatarImage src={row.original.image ?? undefined} alt={row.original.name} />
            <AvatarFallback>
              {row.original.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <span className="font-medium">{row.original.name}</span>
        </div>
      ),
    },
    {
      accessorKey: 'email',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Email" />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span>{row.original.email}</span>
          {row.original.emailVerified && (
            <Badge variant="secondary" className="text-xs">Verified</Badge>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Created" />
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
          actions={[
            createEditAction<User>((user) => setEditUser(user)),
            createDeleteAction<User>((user) => setDeleteUser(user)),
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <DataTable
        columns={columns}
        data={data?.users ?? []}
        isLoading={isLoading}
        title="Users"
        description="Manage user accounts"
        searchPlaceholder="Search users..."
        searchValue={search}
        onSearchChange={setSearch}
        pagination={data?.pagination}
        onPaginationChange={setPage}
        emptyMessage="No users found."
        headerActions={
          <Button onClick={() => setCreateOpen(true)}>
            <HugeiconsIcon icon={Add01Icon} data-icon="inline-start" />
            Create User
          </Button>
        }
      />

      {/* Create Sheet */}
      <Sheet open={createOpen} onOpenChange={setCreateOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Create New User</SheetTitle>
            <SheetDescription>Add a new user to the system</SheetDescription>
          </SheetHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const formData = new FormData(e.currentTarget)
              createMutation.mutate({
                name: formData.get('name') as string,
                email: formData.get('email') as string,
                image: (formData.get('image') as string) || undefined,
              })
            }}
            className="mt-4 space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="image">Image URL (optional)</Label>
              <Input id="image" name="image" type="url" />
            </div>
            <Button type="submit" className="w-full" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create User'}
            </Button>
          </form>
        </SheetContent>
      </Sheet>

      {/* Edit Sheet */}
      <Sheet open={!!editUser} onOpenChange={(open) => !open && setEditUser(null)}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Edit User</SheetTitle>
            <SheetDescription>Update user information</SheetDescription>
          </SheetHeader>
          {editUser && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const formData = new FormData(e.currentTarget)
                updateMutation.mutate({
                  id: editUser.id,
                  name: formData.get('name') as string,
                  email: formData.get('email') as string,
                  image: (formData.get('image') as string) || null,
                })
              }}
              className="mt-4 space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input id="edit-name" name="name" defaultValue={editUser.name} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  name="email"
                  type="email"
                  defaultValue={editUser.email}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-image">Image URL</Label>
                <Input
                  id="edit-image"
                  name="image"
                  type="url"
                  defaultValue={editUser.image || ''}
                />
              </div>
              <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Updating...' : 'Update User'}
              </Button>
            </form>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteUser} onOpenChange={() => setDeleteUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteUser?.name}</strong>? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteUser && deleteMutation.mutate({ id: deleteUser.id })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
