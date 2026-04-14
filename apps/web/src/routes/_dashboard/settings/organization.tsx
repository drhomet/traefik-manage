import { createFileRoute } from '@tanstack/react-router'
import { authClient } from '@traefik-manage/auth/client'
import { OrganizationGeneralForm } from '@/components/organization/organization-general-form'
import { DeleteOrganizationCard } from '@/components/organization/delete-organization-card'
import { RoleGuard } from '@/components/role-guard'
import { Separator } from '@/components/ui/separator'

export const Route = createFileRoute('/_dashboard/settings/organization')({
  ssr: 'data-only',
  component: OrganizationSettingsPage,
})

function OrganizationSettingsPage() {
  const { data: activeOrg, isPending } = authClient.useActiveOrganization()

  if (isPending) {
    return <div className="p-8">Loading organization details...</div>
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
            Organization Settings
          </h2>
          <p className="text-muted-foreground">
            Manage your organization's profile and preferences.
          </p>
        </div>
        <Separator />

        <div className="space-y-6">
          <section>
            <h3 className="text-lg font-medium mb-4">General</h3>
            <OrganizationGeneralForm
              defaultValues={{
                name: activeOrg.name,
                slug: activeOrg.slug,
              }}
              organizationId={activeOrg.id}
            />
          </section>

          <section>
            <h3 className="text-lg font-medium text-destructive mb-4">
              Danger Zone
            </h3>
            <DeleteOrganizationCard organizationId={activeOrg.id} />
          </section>
        </div>
      </div>
    </RoleGuard>
  )
}
