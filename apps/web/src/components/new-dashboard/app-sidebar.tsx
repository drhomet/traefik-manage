'use client'

import * as React from 'react'
import {
  LayoutDashboard,
  Database,
  File,
  HelpCircle,
  FileBarChart,
  Search,
  Settings2,
  Users,
} from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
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
      title: 'Dashboard',
      url: '/dashboard',
      icon: LayoutDashboard,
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

import { useRole } from '@/hooks/use-role'

import { authClient } from '@quiz-hustlers/auth/client'

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { canManageOrganization } = useRole()
  const { data: session, isPending } = authClient.useSession()

  const navSecondary = React.useMemo(() => {
    return data.navSecondary
      .map((item) => {
        if (item.title === 'Settings') {
          if (!canManageOrganization) return null
          return { ...item, url: '/settings/organization' }
        }
        return item
      })
      .filter((item) => item !== null) as typeof data.navSecondary
  }, [canManageOrganization])

  const currentUser = React.useMemo(
    () => ({
      name: session?.user.name || 'User',
      email: session?.user.email || '',
      avatar: session?.user.image || '',
    }),
    [session],
  )

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <OrganizationSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavDocuments items={data.documents} />
        <NavSecondary items={navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        {isPending ? (
          <div className="flex items-center gap-2 p-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        ) : (
          <NavUser user={currentUser} />
        )}
      </SidebarFooter>
    </Sidebar>
  )
}
