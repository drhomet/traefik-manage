import { createFileRoute } from '@tanstack/react-router'
import { authClient } from '@traefik-manage/auth/client'
import { orpc } from '@/lib/orpc'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Search, Loader2, AlertCircle } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export const Route = createFileRoute('/_dashboard/dashboard/routers')({
  ssr: 'data-only',
  component: RoutersPage,
})

function SourceBadge({ source, sourceFile }: { source: string; sourceFile?: string }) {
  const variants: Record<string, 'default' | 'secondary' | 'outline' | 'destructive'> = {
    api: 'default',
    file: 'secondary',
    docker: 'outline',
    daemon: 'outline',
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
  const [sourceFilter, setSourceFilter] = useState<string>('all')

  const { data, isPending, error } = useQuery(
    orpc.traefik.routers.queryOptions({
      input: { organizationId: activeOrg?.id ?? '' },
      enabled: !!activeOrg?.id,
    }),
  )

  const routers = (data?.routers ?? []).filter((r) => {
    if (sourceFilter !== 'all' && r.source !== sourceFilter) return false
    if (!search) return true
    const q = search.toLowerCase()
    return (
      r.name.toLowerCase().includes(q) ||
      r.rule.toLowerCase().includes(q) ||
      r.service.toLowerCase().includes(q)
    )
  })

  const availableSources = [...new Set((data?.routers ?? []).map((r) => r.source))]

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Routers</h2>
          <p className="text-muted-foreground">
            HTTP routers from your Traefik instance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {availableSources.length > 1 && (
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All sources</SelectItem>
                {availableSources.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search routers..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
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
                <TableHead>Rule</TableHead>
                <TableHead>Entrypoints</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Middlewares</TableHead>
                <TableHead>TLS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {routers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    {search ? 'No routers match your search.' : 'No routers found. Check your connection settings.'}
                  </TableCell>
                </TableRow>
              ) : (
                routers.map((router) => (
                  <TableRow key={router.name}>
                    <TableCell className="font-medium font-mono text-sm">
                      {router.name}
                    </TableCell>
                    <TableCell>
                      <SourceBadge source={router.source} sourceFile={router.sourceFile} />
                    </TableCell>
                    <TableCell className="font-mono text-xs max-w-xs truncate">
                      {router.rule}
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
                    <TableCell className="font-mono text-sm">
                      {router.service}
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
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}
