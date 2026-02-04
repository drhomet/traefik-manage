import { createFileRoute, Outlet } from '@tanstack/react-router'
import { authMiddleware } from '@/lib/auth'

export const Route = createFileRoute('/old-dashboard/admin')({
  component: AdminLayout,
  server: {
    middleware: [authMiddleware],
  },
})

function AdminLayout() {
  return <Outlet />
}
