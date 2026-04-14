import { authClient } from '@traefik-manage/auth/client'
import { useRouter } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { adminClient } from '@/lib/admin-client'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

export function InviteMemberDialog() {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'admin' | 'member'>('member')
  const { data: activeOrg } = authClient.useActiveOrganization()
  const router = useRouter()

  const inviteMutation = useMutation({
    mutationFn: async (data: {
      email: string
      role: 'admin' | 'member'
      organizationId: string
    }) => {
      // @ts-ignore
      return await adminClient.members.invite(data)
    },
    onSuccess: () => {
      toast.success('Invitation sent successfully')
      setOpen(false)
      setEmail('')
      setRole('member')
      router.invalidate()
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const handleInvite = () => {
    if (!activeOrg?.id) return

    inviteMutation.mutate({
      email,
      role,
      organizationId: activeOrg.id,
    })
  }

  const { data: session } = authClient.useSession()
  const myMember = activeOrg?.members.find((m) => m.userId === session?.user.id)
  const isOwnerOrAdmin =
    myMember?.role === 'owner' || myMember?.role === 'admin'
  if (!isOwnerOrAdmin) return null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <UserPlus className="mr-2 h-4 w-4" />
        Invite Member
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Invite Member</DialogTitle>
          <DialogDescription>
            Invite a new member to your organization. They will receive an email
            invitation.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="email" className="text-right">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="col-span-3"
              placeholder="user@example.com"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="role" className="text-right">
              Role
            </Label>
            <Select
              value={role}
              onValueChange={(value) => setRole(value as 'admin' | 'member')}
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
            type="submit"
            onClick={handleInvite}
            disabled={inviteMutation.isPending}
          >
            {inviteMutation.isPending ? 'Sending...' : 'Send Invitation'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
