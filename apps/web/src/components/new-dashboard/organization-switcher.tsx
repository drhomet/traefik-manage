'use client'

import { Check, ChevronsUpDown, GalleryVerticalEnd, Plus } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { useNavigate } from '@tanstack/react-router'
import { authClient } from '@traefik-manage/auth/client'

export function OrganizationSwitcher() {
  const { isMobile } = useSidebar()
  const { data: organizations, isPending: isPendingOrgs } =
    authClient.useListOrganizations()
  const { data: activeOrg, isPending: isPendingActiveOrg } =
    authClient.useActiveOrganization()
  const navigate = useNavigate()

  // If no active org is loaded yet, but we have orgs, default to first or show placeholder
  // Better-auth usually handles default active org, but we can be safe.

  // Placeholder for "Create Team" action
  const createOrganization = () => {
    navigate({ to: '/onboarding/create-organization' })
  }

  const handleSetActive = (organizationId: string) => {
    authClient.organization.setActive({
      organizationId,
    })
  }

  const isLoading = isPendingOrgs || isPendingActiveOrg

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 p-2">
        <Skeleton className="h-8 w-8 rounded-lg" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
    )
  }

  const currentOrg = activeOrg || (organizations && organizations[0])

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={(props, { open }) => (
              <SidebarMenuButton
                size="lg"
                data-state={open ? 'open' : 'closed'}
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                {...props}
              >
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  {currentOrg?.logo ? (
                    <img
                      src={currentOrg.logo}
                      alt={currentOrg.name}
                      className="size-4"
                    />
                  ) : (
                    <GalleryVerticalEnd className="size-4" />
                  )}
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold text-foreground">
                    {currentOrg?.name ?? 'Select Organization'}
                  </span>
                  <span className="truncate text-xs">
                    {/* Plan or other info could go here */}
                    {currentOrg?.name ? 'Organization' : ''}
                  </span>
                </div>
                <ChevronsUpDown className="ml-auto" />
              </SidebarMenuButton>
            )}
          />
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
            align="start"
            side={isMobile ? 'bottom' : 'right'}
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Organizations
              </DropdownMenuLabel>
              {organizations?.map((org, index) => (
                <DropdownMenuItem
                  key={org.id}
                  onClick={() => handleSetActive(org.id)}
                  className="gap-2 p-2"
                >
                  <div className="flex size-6 items-center justify-center rounded-sm border">
                    {
                      activeOrg?.id === org.id ? (
                        <Check className="size-4 shrink-0" />
                      ) : null // Or logo
                    }
                  </div>
                  {org.name}
                  <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="gap-2 p-2"
              onClick={createOrganization}
            >
              <div className="flex size-6 items-center justify-center rounded-md border bg-background">
                <Plus className="size-4" />
              </div>
              <div className="font-medium text-muted-foreground">
                Add Organization
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
