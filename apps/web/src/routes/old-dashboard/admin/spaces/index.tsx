import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import { adminQueryUtils } from '@/lib/admin-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  DataTable,
  DataTableColumnHeader,
  DataTableRowActions,
  createEditAction,
  createDeleteAction,
} from '@/components/data-table'
import { HugeiconsIcon } from '@hugeicons/react'
import { Add01Icon, UserMultiple02Icon } from '@hugeicons/core-free-icons'

export const Route = createFileRoute('/old-dashboard/admin/spaces/')({
  component: AdminSpacesPage,
})

interface Space {
  id: string
  name: string
  slug: string
  logo: string | null
  memberCount: number
  createdAt: Date
}

function AdminSpacesPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [deleteSpace, setDeleteSpace] = useState<Space | null>(null)
  const [editSpace, setEditSpace] = useState<Space | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  const { data, isLoading, refetch } = useQuery(
    adminQueryUtils.spaces.list.queryOptions({
      input: { page, limit: 10, search: search || undefined },
    })
  )

  const deleteMutation = useMutation(
    adminQueryUtils.spaces.remove.mutationOptions({
      onSuccess: () => {
        refetch()
        setDeleteSpace(null)
      },
    })
  )

  const updateMutation = useMutation(
    adminQueryUtils.spaces.update.mutationOptions({
      onSuccess: () => {
        refetch()
        setEditSpace(null)
      },
    })
  )

  const createMutation = useMutation(
    adminQueryUtils.spaces.create.mutationOptions({
      onSuccess: () => {
        refetch()
        setCreateOpen(false)
      },
    })
  )

  const columns: ColumnDef<Space>[] = [
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Name" />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar className="size-8 rounded-lg">
            <AvatarImage src={row.original.logo ?? undefined} alt={row.original.name} />
            <AvatarFallback className="rounded-lg">
              {row.original.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div>
            <span className="font-medium">{row.original.name}</span>
            <p className="text-sm text-muted-foreground">/{row.original.slug}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'memberCount',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Members" />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <HugeiconsIcon icon={UserMultiple02Icon} className="size-4 text-muted-foreground" />
          <span>{row.original.memberCount}</span>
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
            {
              label: 'Manage Members',
              icon: UserMultiple02Icon,
              onClick: () => {
                void navigate({ to: '/old-dashboard/admin/spaces/$spaceId/members', params: { spaceId: row.original.id } })
              },
            },
            createEditAction<Space>((space) => setEditSpace(space)),
            createDeleteAction<Space>((space) => setDeleteSpace(space)),
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <DataTable
        columns={columns}
        data={data?.spaces ?? []}
        isLoading={isLoading}
        title="Spaces"
        description="Manage spaces and organizations"
        searchPlaceholder="Search spaces..."
        searchValue={search}
        onSearchChange={setSearch}
        pagination={data?.pagination}
        onPaginationChange={setPage}
        emptyMessage="No spaces found."
        headerActions={
          <Sheet open={createOpen} onOpenChange={setCreateOpen}>
            <SheetTrigger className="focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium outline-none transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 h-9 px-4 py-2">
              <HugeiconsIcon icon={Add01Icon} data-icon="inline-start" />
              Create Space
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Create New Space</SheetTitle>
                <SheetDescription>Add a new space/organization</SheetDescription>
              </SheetHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const formData = new FormData(e.currentTarget)
                  createMutation.mutate({
                    name: formData.get('name') as string,
                    slug: formData.get('slug') as string,
                    logo: (formData.get('logo') as string) || undefined,
                  })
                }}
                className="mt-4 space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" name="name" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="slug">Slug</Label>
                  <Input
                    id="slug"
                    name="slug"
                    required
                    pattern="[a-z0-9-]+"
                    placeholder="my-space"
                    title="Lowercase letters, numbers, and hyphens only"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="logo">Logo URL (optional)</Label>
                  <Input id="logo" name="logo" type="url" />
                </div>
                <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Creating...' : 'Create Space'}
                </Button>
              </form>
            </SheetContent>
          </Sheet>
        }
      />

      {/* Edit Sheet */}
      <Sheet open={!!editSpace} onOpenChange={(open) => !open && setEditSpace(null)}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Edit Space</SheetTitle>
            <SheetDescription>Update space information</SheetDescription>
          </SheetHeader>
          {editSpace && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const formData = new FormData(e.currentTarget)
                updateMutation.mutate({
                  id: editSpace.id,
                  name: formData.get('name') as string,
                  slug: formData.get('slug') as string,
                  logo: (formData.get('logo') as string) || null,
                })
              }}
              className="mt-4 space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input id="edit-name" name="name" defaultValue={editSpace.name} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-slug">Slug</Label>
                <Input
                  id="edit-slug"
                  name="slug"
                  defaultValue={editSpace.slug}
                  required
                  pattern="[a-z0-9-]+"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-logo">Logo URL</Label>
                <Input
                  id="edit-logo"
                  name="logo"
                  type="url"
                  defaultValue={editSpace.logo || ''}
                />
              </div>
              <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Updating...' : 'Update Space'}
              </Button>
            </form>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteSpace} onOpenChange={() => setDeleteSpace(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Space</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteSpace?.name}</strong>? This will also
              remove all members. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteSpace && deleteMutation.mutate({ id: deleteSpace.id })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
