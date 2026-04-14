import { authClient } from '@traefik-manage/auth/client'
import { MoreHorizontal, Trash2, UserCog } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { adminClient } from '@/lib/admin-client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export type Member =
  (typeof authClient.$Infer.ActiveOrganization)['members'][number]

export function MemberActions({ member }: { member: Member }) {
  const { data: activeOrg } = authClient.useActiveOrganization()
  const queryClient = useQueryClient()
  const [openRemove, setOpenRemove] = useState(false)
  const [openRole, setOpenRole] = useState(false)
  const [role, setRole] = useState<Member['role']>(member.role)

  const { data: session } = authClient.useSession()

  // Find my member record to check permissions
  const myMember = activeOrg?.members.find((m) => m.userId === session?.user.id)
  const isOwner = myMember?.role === 'owner'
  const isAdmin = myMember?.role === 'admin'
  const canManage = isOwner || isAdmin
  const isSelf = member.userId === session?.user.id

  // Remove Mutation
  const removeMutation = useMutation({
    mutationFn: async () => {
      // @ts-ignore
      return await adminClient.members.remove({
        id: member.id,
        organizationId: activeOrg!.id,
      })
    },
    onSuccess: () => {
      toast.success('Member removed successfully')
      queryClient.invalidateQueries()
    },
    onError: (e) => toast.error(e.message),
  })

  // Update Role Mutation
  const updateRoleMutation = useMutation({
    mutationFn: async (newRole: 'admin' | 'member') => {
      // @ts-ignore
      return await adminClient.members.updateRole({
        id: member.id,
        organizationId: activeOrg!.id,
        role: newRole,
      })
    },
    onSuccess: () => {
      toast.success('Role updated successfully')
      setOpenRole(false)
      queryClient.invalidateQueries()
    },
    onError: (e) => toast.error(e.message),
  })

  // Don't show actions if: not a manager, viewing yourself, or viewing the owner
  if (!canManage || isSelf || member.role === 'owner') return null

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              className="h-8 w-8 p-0 grid place-items-center"
            />
          }
        >
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => navigator.clipboard.writeText(member.id)}
            >
              Copy ID
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => setOpenRole(true)}>
              <UserCog className="mr-2 h-4 w-4" />
              Change Role
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
              onClick={() => setOpenRemove(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Remove Member
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Remove Confirmation */}
      <AlertDialog open={openRemove} onOpenChange={setOpenRemove}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove {member.user.name} from the organization.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                removeMutation.mutate()
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={removeMutation.isPending}
            >
              {removeMutation.isPending ? 'Removing...' : 'Remove'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Change Role Dialog */}
      <Dialog open={openRole} onOpenChange={setOpenRole}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Role</DialogTitle>
            <DialogDescription>
              Select a new role for {member.user.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="role" className="text-right">
                Role
              </Label>
              <Select
                value={role}
                onValueChange={(value) => setRole(value as Member['role'])}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="member">Member</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() =>
                updateRoleMutation.mutate(role as 'admin' | 'member')
              }
              disabled={updateRoleMutation.isPending}
            >
              {updateRoleMutation.isPending ? 'Updating...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
