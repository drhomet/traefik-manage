import { useQuery } from '@tanstack/react-query'
import { orpc } from '@/lib/orpc'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

export function DaemonList({ organizationId }: { organizationId: string }) {
  const { data: daemons, isPending } = useQuery(
    orpc.connection.listDaemons.queryOptions({
      input: { organizationId },
    }),
  )

  if (isPending) {
    return <div className="text-sm text-muted-foreground">Loading daemons...</div>
  }

  if (!daemons || daemons.length === 0) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-sm text-muted-foreground">
          No daemon hosts registered yet. Deploy the traefik-manage daemon on remote
          Docker hosts to see their container labels here.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-2">
      {daemons.map((daemon) => (
        <Card key={daemon.id}>
          <CardContent className="flex items-center justify-between py-3">
            <div>
              <p className="font-medium">{daemon.name}</p>
              <p className="text-sm text-muted-foreground">{daemon.hostUrl}</p>
            </div>
            <div className="flex items-center gap-3">
              {daemon.lastSeenAt && (
                <span className="text-xs text-muted-foreground">
                  Last seen: {new Date(daemon.lastSeenAt).toLocaleString()}
                </span>
              )}
              <Badge variant={daemon.online ? 'default' : 'secondary'}>
                {daemon.online ? 'Online' : 'Offline'}
              </Badge>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
