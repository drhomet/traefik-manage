'use client'

import * as React from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { flexRender, type Row } from '@tanstack/react-table'

import { TableCell, TableRow } from '@/components/ui/table'
import { SortableRowContext } from '@/components/new-data-table/data-table-drag-handle'

interface DataTableRowProps<TData> {
  row: Row<TData>
}

export function DraggableRow<TData>({ row }: DataTableRowProps<TData>) {
  const {
    transform,
    transition,
    setNodeRef,
    isDragging,
    attributes,
    listeners,
  } = useSortable({
    id: (row.original as any).id,
  })

  return (
    <SortableRowContext.Provider value={{ attributes, listeners }}>
      <TableRow
        data-state={row.getIsSelected() && 'selected'}
        data-dragging={isDragging}
        ref={setNodeRef}
        className="data-[dragging=true]:opacity-80 relative z-0 data-[dragging=true]:z-10"
        style={{
          transform: CSS.Transform.toString(transform),
          transition: transition,
        }}
      >
        {row.getVisibleCells().map((cell) => (
          <TableCell key={cell.id}>
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </TableCell>
        ))}
      </TableRow>
    </SortableRowContext.Provider>
  )
}

export function StaticRow<TData>({
  row,
  className,
}: DataTableRowProps<TData> & { className?: string }) {
  return (
    <TableRow
      data-state={row.getIsSelected() && 'selected'}
      className={className}
    >
      {row.getVisibleCells().map((cell) => (
        <TableCell key={cell.id}>
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ))}
    </TableRow>
  )
}
