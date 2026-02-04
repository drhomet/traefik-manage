'use client'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { HugeiconsIcon } from '@hugeicons/react'
import { MoreHorizontalIcon, Edit02Icon, Delete02Icon, ViewIcon } from '@hugeicons/core-free-icons'

export interface RowAction<TData> {
  label: string
  icon?: any
  onClick: (row: TData) => void
  variant?: 'default' | 'destructive'
  separator?: boolean
}

interface DataTableRowActionsProps<TData> {
  row: TData
  actions: RowAction<TData>[]
}

export function DataTableRowActions<TData>({
  row,
  actions,
}: DataTableRowActionsProps<TData>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex size-8 items-center justify-center rounded-md p-0 hover:bg-muted data-[state=open]:bg-muted"
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
        <span className="sr-only">Open menu</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[160px]">
        {actions.map((action, index) => (
          <div key={index}>
            {action.separator && <DropdownMenuSeparator />}
            <DropdownMenuItem
              onClick={() => action.onClick(row)}
              className={action.variant === 'destructive' ? 'text-destructive focus:text-destructive' : ''}
            >
              {action.icon && (
                <HugeiconsIcon icon={action.icon} className="mr-2 size-4" />
              )}
              {action.label}
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Pre-configured action helpers
export function createEditAction<TData>(onEdit: (row: TData) => void): RowAction<TData> {
  return {
    label: 'Edit',
    icon: Edit02Icon,
    onClick: onEdit,
  }
}

export function createDeleteAction<TData>(onDelete: (row: TData) => void): RowAction<TData> {
  return {
    label: 'Delete',
    icon: Delete02Icon,
    onClick: onDelete,
    variant: 'destructive',
    separator: true,
  }
}

export function createViewAction<TData>(onView: (row: TData) => void): RowAction<TData> {
  return {
    label: 'View',
    icon: ViewIcon,
    onClick: onView,
  }
}
