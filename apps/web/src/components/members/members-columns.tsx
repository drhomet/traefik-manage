import { ColumnDef } from '@tanstack/react-table'
import { format } from 'date-fns'
import { authClient } from '@traefik-manage/auth/client'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { MemberActions, type Member } from './member-actions'

function MemberNameCell({ member }: { member: Member }) {
  const { data: session } = authClient.useSession()
  const isMe = member.userId === session?.user.id

  return (
    <div className="flex items-center gap-2">
      <Avatar className="h-8 w-8">
        <AvatarImage src={member.user.image || ''} alt={member.user.name} />
        <AvatarFallback>{member.user.name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="flex flex-col">
        <span className="font-medium text-sm">
          {member.user.name}
          {isMe && (
            <span className="text-muted-foreground font-normal ml-1">
              (You)
            </span>
          )}
        </span>
        <span className="text-xs text-muted-foreground">
          {member.user.email}
        </span>
      </div>
    </div>
  )
}

export const membersColumns: ColumnDef<Member>[] = [
  {
    accessorKey: 'user.name',
    header: 'Member',
    cell: ({ row }) => <MemberNameCell member={row.original} />,
  },
  {
    accessorKey: 'role',
    header: 'Role',
    cell: ({ row }) => {
      const role = row.original.role
      return (
        <Badge
          variant={
            role === 'owner'
              ? 'default'
              : role === 'admin'
                ? 'secondary'
                : 'outline'
          }
        >
          {role}
        </Badge>
      )
    },
  },
  {
    accessorKey: 'createdAt',
    header: 'Joined',
    cell: ({ row }) => format(new Date(row.original.createdAt), 'MMM d, yyyy'),
  },
  {
    id: 'actions',
    cell: ({ row }) => <MemberActions member={row.original} />,
  },
]
