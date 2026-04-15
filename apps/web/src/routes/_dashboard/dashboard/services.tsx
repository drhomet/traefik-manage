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
import { Card, CardContent } from '@/components/ui/card'
import { Search, Loader2, AlertCircle } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export const Route = createFileRoute('/_dashboard/dashboard/services')({
  ssr: 'data-only',
  component: ServicesPage,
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

function ServicesPage() {
  const { data: activeOrg } = authClient.useActiveOrganization()
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState<string>('all')

  const { data, isPending } = useQuery(
    orpc.traefik.services.queryOptions({
      input: { organizationId: activeOrg?.id ?? '' },
      enabled: !!activeOrg?.id,
    }),
  )

  const services = (data?.services ?? []).filter((s) => {
    if (sourceFilter !== 'all' && s.source !== sourceFilter) return false
    if (!search) return true
    const q = search.toLowerCase()
    return (
      s.name.toLowerCase().includes(q) ||
      s.loadBalancerUrls.some((url) => url.toLowerCase().includes(q))
    )
  })

  const availableSources = [...new Set((data?.services ?? []).map((s) => s.source))]

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Services</h2>
          <p className="text-muted-foreground">
            Backend services registered in your Traefik instance.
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
              placeholder="Search services..."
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
                <TableHead>Load Balancer URLs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {services.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                    {search ? 'No services match your search.' : 'No services found. Check your connection settings.'}
                  </TableCell>
                </TableRow>
              ) : (
                services.map((service) => (
                  <TableRow key={service.name}>
                    <TableCell className="font-medium font-mono text-sm">
                      {service.name}
                    </TableCell>
                    <TableCell>
                      <SourceBadge source={service.source} sourceFile={service.sourceFile} />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {service.loadBalancerUrls.map((url) => (
                          <code key={url} className="text-xs bg-muted px-1.5 py-0.5 rounded">
                            {url}
                          </code>
                        ))}
                      </div>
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
