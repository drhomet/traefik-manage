import { createFileRoute, Outlet } from '@tanstack/react-router'
import { AppSidebar } from "@/components/new-dashboard/app-sidebar"
import { SiteHeader } from "@/components/new-dashboard/site-header"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { authMiddleware } from '@/lib/auth'

export const Route = createFileRoute('/_dashboard')({
  component: DashboardLayout,
  server: {
    middleware: [authMiddleware],
  },
})

function DashboardLayout() {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <Outlet />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
