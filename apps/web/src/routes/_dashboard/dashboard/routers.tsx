import { createFileRoute } from '@tanstack/react-router'
import { authClient } from '@traefik-manage/auth/client'
import { orpc } from '@/lib/orpc'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import { Search, Loader2, AlertCircle, ExternalLink, Plus, Pencil } from 'lucide-react'
import { RouterModal } from '@/components/traefik/router-modal'
import type { Router } from '@traefik-manage/traefik'

export const Route = createFileRoute('/_dashboard/dashboard/routers')({
  ssr: 'data-only',
  component: RoutersPage,
})

/** Extract hostname(s) from a Traefik rule like Host(`foo.com`) */
function parseHostsFromRule(rule: string): string[] {
  const matches = [...rule.matchAll(/Host\(`([^`]+)`\)/g)]
  return matches.map((m) => m[1])
}

function SourceBadge({ source, sourceFile }: { source: string; sourceFile?: string }) {
  const variants: Record<string, 'default' | 'secondary' | 'outline'> = {
    file: 'secondary',
    docker: 'outline',
  }
  return (
    <div className="flex flex-col gap-0.5">
      <Badge variant={variants[source] ?? 'secondary'}>{source}</Badge>
      {sourceFile && (
        <span className="text-[10px] text-muted-foreground truncate max-w-[120px]" title={sourceFile}>
          {sourceFile.split('/').pop()}
        </span>
      )}
    </div>
  )
}

function RoutersPage() {
  const { data: activeOrg } = authClient.useActiveOrganization()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRouter, setEditingRouter] = useState<Router | undefined>()

  const { data, isPending } = useQuery(
    orpc.traefik.routers.queryOptions({
      input: { organizationId: activeOrg?.id ?? '' },
      enabled: !!activeOrg?.id,
    }),
  )

  const routers = (data?.routers ?? []).filter((r) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      r.name.toLowerCase().includes(q) ||
      r.rule.toLowerCase().includes(q) ||
      r.service.toLowerCase().includes(q) ||
      (r.backendUrls ?? []).some((u: string) => u.toLowerCase().includes(q))
    )
  })

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Routers</h2>
          <p className="text-muted-foreground">
            HTTP routers and their backend targets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search routers..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            onClick={() => {
              setEditingRouter(undefined)
              setModalOpen(true)
            }}
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Router
          </Button>
        </div>
      </div>

      {data?.error && (
        <Card className="border-destructive">
          <CardContent className="flex items-center gap-2 py-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" />
            {data.error}
          </CardContent>
        </Card>
      )}

      {isPending ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Host</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>URL(s)</TableHead>
                <TableHead>Entrypoints</TableHead>
                <TableHead>Middlewares</TableHead>
                <TableHead>TLS</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {routers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                    {search ? 'No routers match your search.' : 'No routers found. Check your connection settings.'}
                  </TableCell>
                </TableRow>
              ) : (
                routers.map((router, i) => {
                  const hosts = parseHostsFromRule(router.rule)
                  const scheme = router.tls ? 'https' : 'http'

                  return (
                    <TableRow key={`${router.name}-${router.host}-${i}`}>
                      <TableCell className="font-medium font-mono text-sm">
                        {router.name}
                      </TableCell>
                      <TableCell>
                        <SourceBadge source={router.source} sourceFile={router.sourceFile} />
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {router.host}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {hosts.length > 0 ? (
                          <div className="flex flex-col gap-1">
                            {hosts.map((h) => (
                              <a
                                key={h}
                                href={`${scheme}://${h}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300 hover:underline"
                              >
                                {h}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground font-mono">
                            {router.rule}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {(router.backendUrls ?? []).length > 0 ? (
                          <div className="flex flex-col gap-0.5">
                            {(router.backendUrls as string[]).map((url) => (
                              <code key={url} className="text-xs bg-muted px-1.5 py-0.5 rounded">
                                {url}
                              </code>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">{router.service}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {router.entryPoints.map((ep) => (
                            <Badge key={ep} variant="outline" className="text-xs">
                              {ep}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {router.middlewares.map((mw) => (
                            <Badge key={mw} variant="secondary" className="text-xs">
                              {mw}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        {router.tls ? (
                          <Badge variant="default" className="text-xs">TLS</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {router.source === 'file' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditingRouter(router)
                              setModalOpen(true)
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      <RouterModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        organizationId={activeOrg?.id ?? ''}
        router={editingRouter}
      />
    </div>
  )
}
