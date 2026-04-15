import { createFileRoute } from '@tanstack/react-router'
import { authClient } from '@traefik-manage/auth/client'
import { orpc } from '@/lib/orpc'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Loader2, Route as RouteIcon, Server, Layers } from 'lucide-react'
import { Link } from '@tanstack/react-router'

export const Route = createFileRoute('/_dashboard/dashboard/')({
  ssr: 'data-only',
  component: DashboardHome,
})

function HostBreakdown({ byHost }: { byHost: Record<string, number> }) {
  const entries = Object.entries(byHost)
  if (entries.length === 0) return null

  return (
    <div className="flex gap-1.5 flex-wrap mt-2">
      {entries.map(([host, count]) => (
        <Badge
          key={host}
          variant={host === 'local' ? 'secondary' : 'outline'}
          className="text-xs"
        >
          {host}: {count}
        </Badge>
      ))}
    </div>
  )
}

function DashboardHome() {
  const { data: activeOrg } = authClient.useActiveOrganization()

  const { data: summary, isPending } = useQuery(
    orpc.traefik.summary.queryOptions({
      input: { organizationId: activeOrg?.id ?? '' },
      enabled: !!activeOrg?.id,
    }),
  )

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const cards = [
    {
      title: 'Routers',
      icon: RouteIcon,
      total: summary?.routers.total ?? 0,
      byHost: summary?.routers.byHost ?? {},
      href: '/dashboard/routers',
    },
    {
      title: 'Services',
      icon: Server,
      total: summary?.services.total ?? 0,
      byHost: summary?.services.byHost ?? {},
      href: '/dashboard/services',
    },
    {
      title: 'Middlewares',
      icon: Layers,
      total: summary?.middlewares.total ?? 0,
      byHost: summary?.middlewares.byHost ?? {},
      href: '/dashboard/middlewares',
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground">
          Overview of your Traefik configuration across all hosts.
        </p>
      </div>

      {(summary?.hosts?.length ?? 0) > 0 && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Hosts:</span>
          {summary!.hosts.map((h) => (
            <Badge key={h} variant={h === 'local' ? 'default' : 'outline'}>
              {h === 'local' ? 'This Host' : h}
            </Badge>
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.title} to={card.href} className="block">
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                <card.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{card.total}</div>
                <HostBreakdown byHost={card.byHost} />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {(summary?.routers.total ?? 0) === 0 &&
       (summary?.services.total ?? 0) === 0 &&
       (summary?.middlewares.total ?? 0) === 0 && (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <p className="text-muted-foreground">
              No configuration data found. Get started by configuring a connection source:
            </p>
            <div className="flex justify-center gap-2">
              <Link to="/settings/connection">
                <Badge variant="outline" className="cursor-pointer text-sm py-1 px-3">
                  Connection Settings
                </Badge>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
