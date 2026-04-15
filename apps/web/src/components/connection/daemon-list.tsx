import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { orpc } from '@/lib/orpc'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { useState } from 'react'
import { Trash2, Copy, Check } from 'lucide-react'

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-6 w-6"
      onClick={() => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
    </Button>
  )
}

export function DaemonList({ organizationId }: { organizationId: string }) {
  const queryClient = useQueryClient()
  const [showRegister, setShowRegister] = useState(false)
  const [name, setName] = useState('')
  const [hostUrl, setHostUrl] = useState('')

  const { data: daemons, isPending } = useQuery(
    orpc.connection.listDaemons.queryOptions({
      input: { organizationId },
    }),
  )

  const registerMutation = useMutation(
    orpc.connection.registerDaemon.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: orpc.connection.listDaemons.queryOptions({ input: { organizationId } }).queryKey })
        setShowRegister(false)
        setName('')
        setHostUrl('')
      },
    }),
  )

  const deleteMutation = useMutation(
    orpc.connection.deleteDaemon.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: orpc.connection.listDaemons.queryOptions({ input: { organizationId } }).queryKey })
      },
    }),
  )

  if (isPending) {
    return <div className="text-sm text-muted-foreground">Loading daemons...</div>
  }

  return (
    <div className="space-y-3">
      {(!daemons || daemons.length === 0) && !showRegister && (
        <Card>
          <CardContent className="py-6 text-center text-sm text-muted-foreground">
            No daemon hosts registered yet. Deploy the traefik-manage daemon on remote
            Docker hosts to see their container labels here.
          </CardContent>
        </Card>
      )}

      {daemons?.map((daemon) => (
        <Card key={daemon.id}>
          <CardContent className="py-3 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{daemon.name}</p>
                <p className="text-sm text-muted-foreground">{daemon.hostUrl}</p>
              </div>
              <div className="flex items-center gap-3">
                {daemon.lastSeenAt && (
                  <span className="text-xs text-muted-foreground">
                    {timeAgo(new Date(daemon.lastSeenAt))}
                  </span>
                )}
                <Badge variant={daemon.online ? 'default' : 'secondary'}>
                  {daemon.online ? 'Online' : 'Offline'}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive"
                  onClick={() => deleteMutation.mutate({ organizationId, daemonId: daemon.id })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {(daemon as any).apiKey && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">API Key:</span>
                <code className="bg-muted px-1.5 py-0.5 rounded font-mono">
                  {(daemon as any).apiKey}
                </code>
                <CopyButton text={(daemon as any).apiKey} />
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      {showRegister ? (
        <Card>
          <CardContent className="py-4 space-y-3">
            <Input
              placeholder="Daemon name (e.g. prod-server-1)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              placeholder="Host URL (e.g. https://server1.example.com)"
              value={hostUrl}
              onChange={(e) => setHostUrl(e.target.value)}
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => registerMutation.mutate({ organizationId, name, hostUrl })}
                disabled={!name || !hostUrl || registerMutation.isPending}
              >
                {registerMutation.isPending ? 'Registering...' : 'Register'}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowRegister(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Button variant="outline" size="sm" onClick={() => setShowRegister(true)}>
          + Register Daemon Host
        </Button>
      )}
    </div>
  )
}
