'use client'

import * as React from 'react'
import { GripVertical } from 'lucide-react'

import { Button } from '@/components/ui/button'

export const SortableRowContext = React.createContext<{
  attributes: Record<string, any>
  listeners: any
} | null>(null)

export function DataTableDragHandle({ className }: { className?: string }) {
  const context = React.useContext(SortableRowContext)
  if (!context) return null
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className || 'cursor-move'}
      nativeButton={false}
      render={<span {...context.attributes} {...context.listeners} />}
    >
      <GripVertical className="size-4" />
    </Button>
  )
}
