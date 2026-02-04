import * as React from 'react'
import {
  AiChat02Icon,
  BookOpen01Icon,
  Analytics01Icon,
  CommandIcon,
  Image01Icon,
  Layout01Icon,
  MapsIcon,
  Settings01Icon,
  Activity01Icon,
  UserMultiple02Icon,
  DashboardSpeed01Icon,
} from '@hugeicons/core-free-icons'

import { useRole } from '@/hooks/use-role'
import { NavMain } from '@/components/old-sidebar/nav-main'
import { NavProjects } from '@/components/old-sidebar/nav-projects'
import { NavUser } from '@/components/old-sidebar/nav-user'
import { TeamSwitcher } from '@/components/old-sidebar/team-switcher'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar-old'

// This is sample data.
const data = {
  // User data is now handled by NavUser itself using authClient
  teams: [
    {
      name: 'Acme Inc',
      logo: Image01Icon,
      plan: 'Enterprise',
    },
    {
      name: 'Acme Corp.',
      logo: Activity01Icon,
      plan: 'Startup',
    },
    {
      name: 'Evil Corp.',
      logo: CommandIcon,
      plan: 'Free',
    },
  ],
  navMain: [
    {
      title: 'Dashboard',
      url: '/old-dashboard/dashboard',
      icon: DashboardSpeed01Icon,
      isActive: true,
    },
    {
      title: 'Admin',
      url: '/old-dashboard/admin',
      icon: Settings01Icon,
      items: [
        {
          title: 'Users',
          url: '/old-dashboard/admin/users',
        },
        {
          title: 'Spaces',
          url: '/old-dashboard/admin/spaces',
        },
      ],
    },
    {
      title: 'Playground',
      url: '#',
      icon: CommandIcon,
      items: [
        {
          title: 'History',
          url: '#',
        },
        {
          title: 'Starred',
          url: '#',
        },
        {
          title: 'Settings',
          url: '#',
        },
      ],
    },
    {
      title: 'Documentation',
      url: '#',
      icon: BookOpen01Icon,
      items: [
        {
          title: 'Introduction',
          url: '#',
        },
        {
          title: 'Get Started',
          url: '#',
        },
        {
          title: 'Tutorials',
          url: '#',
        },
        {
          title: 'Changelog',
          url: '#',
        },
      ],
    },
  ],
  projects: [
    {
      name: 'Design Engineering',
      url: '#',
      icon: Layout01Icon,
    },
    {
      name: 'Sales & Marketing',
      url: '#',
      icon: Analytics01Icon,
    },
    {
      name: 'Travel',
      url: '#',
      icon: MapsIcon,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { canManageOrganization } = useRole()

  // Modify navMain to conditionally include Admin
  const filteredNavMain = data.navMain
    .map((item) => {
      if (item.title === 'Admin' && !canManageOrganization) {
        return null
      }
      return item
    })
    .filter(Boolean) as typeof data.navMain

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={filteredNavMain} />
        <NavProjects projects={data.projects} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
