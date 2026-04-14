import { createFileRoute } from '@tanstack/react-router'
import { authClient } from '@traefik-manage/auth/client'
import { RoleGuard } from '@/components/role-guard'
import { Separator } from '@/components/ui/separator'
import { ConnectionSettingsForm } from '@/components/connection/connection-settings-form'
import { DaemonList } from '@/components/connection/daemon-list'

export const Route = createFileRoute('/_dashboard/settings/connection')({
  ssr: 'data-only',
  component: ConnectionSettingsPage,
})

function ConnectionSettingsPage() {
  const { data: activeOrg, isPending } = authClient.useActiveOrganization()

  if (isPending) {
    return <div className="p-8">Loading...</div>
  }

  if (!activeOrg) {
    return <div className="p-8">No active organization found.</div>
  }

  return (
    <RoleGuard
      requiredRole="admin"
      fallback={
        <div className="p-8">You do not have permission to view this page.</div>
      }
    >
      <div className="space-y-6 p-10 pb-16 max-w-4xl">
        <div className="space-y-0.5">
          <h2 className="text-2xl font-bold tracking-tight">
            Connection Settings
          </h2>
          <p className="text-muted-foreground">
            Configure how this environment connects to your Traefik instance.
          </p>
        </div>
        <Separator />

        <div className="space-y-8">
          <section>
            <h3 className="text-lg font-medium mb-4">Traefik API</h3>
            <ConnectionSettingsForm organizationId={activeOrg.id} />
          </section>

          <Separator />

          <section>
            <h3 className="text-lg font-medium mb-4">Daemon Hosts</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Remote Docker hosts reporting container labels via the daemon agent.
            </p>
            <DaemonList organizationId={activeOrg.id} />
          </section>
        </div>
      </div>
    </RoleGuard>
  )
}
