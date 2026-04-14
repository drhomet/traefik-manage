'use client'

import * as React from 'react'
import {
  LayoutDashboard,
  HelpCircle,
  Mail,
  Search,
  Settings2,
  Users,
  Network,
  Route,
  Server,
  Shield,
  Plug,
} from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { ClientOnly } from '@/components/client-only'
import { NavDocuments } from '@/components/new-dashboard/nav-documents'
import { NavMain } from '@/components/new-dashboard/nav-main'
import { NavSecondary } from '@/components/new-dashboard/nav-secondary'
import { NavUser } from '@/components/new-dashboard/nav-user'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from '@/components/ui/sidebar'
import { OrganizationSwitcher } from '@/components/new-dashboard/organization-switcher'

const data = {
  // User data will be fetched from session
  // user: {
  //   name: 'shadcn',
  //   email: 'm@example.com',
  //   avatar: '/avatars/shadcn.jpg',
  // },
  navMain: [
    {
      title: 'Routers',
      url: '/dashboard/routers',
      icon: Route,
    },
    {
      title: 'Services',
      url: '/dashboard/services',
      icon: Server,
    },
    {
      title: 'Middlewares',
      url: '/dashboard/middlewares',
      icon: Shield,
    },
    // {
    //   title: 'Lifecycle',
    //   url: '#',
    //   icon: List,
    // },
    // {
    //   title: 'Analytics',
    //   url: '#',
    //   icon: BarChart2,
    // },
    // {
    //   title: 'Projects',
    //   url: '#',
    //   icon: Folder,
    // },
    // {
    //   title: 'Team',
    //   url: '#',
    //   icon: Users,
    // },
    {
      title: 'Members',
      url: '/dashboard/members',
      icon: Users,
    },
    {
      title: 'Invitations',
      url: '/dashboard/invitations',
      icon: Mail,
    },
  ],
  // navClouds: [
  //   {
  //     title: 'Capture',
  //     icon: Camera,
  //     isActive: true,
  //     url: '#',
  //     items: [
  //       {
  //         title: 'Active Proposals',
  //         url: '#',
  //       },
  //       {
  //         title: 'Archived',
  //         url: '#',
  //       },
  //     ],
  //   },
  //   {
  //     title: 'Proposal',
  //     icon: FileText,
  //     url: '#',
  //     items: [
  //       {
  //         title: 'Active Proposals',
  //         url: '#',
  //       },
  //       {
  //         title: 'Archived',
  //         url: '#',
  //       },
  //     ],
  //   },
  //   {
  //     title: 'Prompts',
  //     icon: Bot,
  //     url: '#',
  //     items: [
  //       {
  //         title: 'Active Proposals',
  //         url: '#',
  //       },
  //       {
  //         title: 'Archived',
  //         url: '#',
  //       },
  //     ],
  //   },
  // ],
  navSecondary: [
    {
      title: 'Get Help',
      url: '#',
      icon: HelpCircle,
    },
    {
      title: 'Connection',
      url: '/settings/connection',
      icon: Plug,
    },
    {
      title: 'Settings',
      url: '/settings/organization',
      icon: Settings2,
    },
    {
      title: 'Search',
      url: '#',
      icon: Search,
    },
  ],
  documents: [
    // {
    //   name: 'Data Library',
    //   url: '#',
    //   icon: Database,
    // },
    // {
    //   name: 'Reports',
    //   url: '#',
    //   icon: FileBarChart,
    // },
    // {
    //   name: 'Word Assistant',
    //   url: '#',
    //   icon: File,
    // },
  ],
}

import { authClient } from '@traefik-manage/auth/client'

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <ClientOnly
          fallback={
            <div className="flex items-center gap-2 p-2">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
          }
        >
          <OrganizationSwitcher />
        </ClientOnly>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavDocuments items={data.documents} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <ClientOnly
          fallback={
            <div className="flex items-center gap-2 p-2">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
          }
        >
          <SidebarUser />
        </ClientOnly>
      </SidebarFooter>
    </Sidebar>
  )
}

function SidebarUser() {
  const { data: session } = authClient.useSession()

  const currentUser = React.useMemo(
    () => ({
      name: session?.user.name || 'User',
      email: session?.user.email || '',
      avatar: session?.user.image || '',
    }),
    [session],
  )

  return <NavUser user={currentUser} />
}
