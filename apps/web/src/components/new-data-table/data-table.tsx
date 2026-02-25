'use client'

import * as React from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Spinner } from '@/components/ui/spinner'

import { DataTablePagination } from './data-table-pagination'
import { DraggableRow, StaticRow } from './data-table-row'
import { DataTableViewOptions } from './data-table-view-options'

export * from './data-table-row'
export * from './data-table-drag-handle'
export * from './data-table-pagination'
export * from './data-table-view-options'

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  setData?: React.Dispatch<React.SetStateAction<TData[]>>
  enableDragging?: boolean
  columnVisibility?: VisibilityState
  onColumnVisibilityChange?: React.Dispatch<
    React.SetStateAction<VisibilityState>
  >
  pageCount?: number
  pagination?: {
    pageIndex: number
    pageSize: number
  }
  onPaginationChange?: (pagination: any) => void
  isLoading?: boolean
  rowClassName?: (row: TData) => string | undefined
}

export function DataTable<TData, TValue>({
  columns,
  data: initialData,
  setData,
  enableDragging = false,
  columnVisibility: controlledColumnVisibility,
  onColumnVisibilityChange: controlledSetColumnVisibility,
  pageCount,
  pagination: controlledPagination,
  onPaginationChange,
  isLoading,
  rowClassName,
}: DataTableProps<TData, TValue>) {
  const [rowSelection, setRowSelection] = React.useState({})
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({})
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  )
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  })
  const sortableId = React.useId()
  const sensors = useSensors(
    useSensor(MouseSensor, {}),
    useSensor(TouchSensor, {}),
    useSensor(KeyboardSensor, {}),
  )

  const finalColumnVisibility = controlledColumnVisibility ?? columnVisibility
  const finalSetColumnVisibility =
    controlledSetColumnVisibility ?? setColumnVisibility

  const table = useReactTable({
    data: initialData,
    columns,
    state: {
      sorting,
      columnVisibility: finalColumnVisibility,
      rowSelection,
      columnFilters,
      pagination: controlledPagination ?? pagination,
    },
    pageCount: pageCount ?? -1, // -1 means auto-calculate if not provided, but for server-side it's required
    manualPagination: !!pageCount,
    getRowId: (row) =>
      (row as any).id?.toString() ||
      (row as any).uid?.toString() ||
      JSON.stringify(row),
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: finalSetColumnVisibility,
    onPaginationChange: onPaginationChange
      ? (updater) => {
          const next =
            typeof updater === 'function'
              ? updater(controlledPagination ?? pagination)
              : updater
          onPaginationChange(next)
        }
      : setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  // We should memoize dataIds only if dragging is enabled to avoid unnecessary work
  const dataIds = React.useMemo<UniqueIdentifier[]>(
    () => (enableDragging ? initialData.map((d: any) => d.id) : []),
    [initialData, enableDragging],
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (active && over && active.id !== over.id && setData) {
      setData((data) => {
        const oldIndex = (data as any[]).findIndex(
          (item) => item.id === active.id,
        )
        const newIndex = (data as any[]).findIndex(
          (item) => item.id === over.id,
        )
        return arrayMove(data, oldIndex, newIndex)
      })
    }
  }

  const TableContent = (
    <Table>
      <TableHeader className="bg-muted sticky top-0 z-10">
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => {
              return (
                <TableHead key={header.id} colSpan={header.colSpan}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                </TableHead>
              )
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody className="**:data-[slot=table-cell]:first:w-8">
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={columns.length} className="h-24 text-center">
              <div className="flex items-center justify-center gap-2">
                <Spinner className="h-4 w-4" />
                <span>Loading...</span>
              </div>
            </TableCell>
          </TableRow>
        ) : table.getRowModel().rows?.length ? (
          enableDragging ? (
            <SortableContext
              items={dataIds}
              strategy={verticalListSortingStrategy}
            >
              {table.getRowModel().rows.map((row) => (
                <DraggableRow key={row.id} row={row} />
              ))}
            </SortableContext>
          ) : (
            table
              .getRowModel()
              .rows.map((row) => (
                <StaticRow
                  key={row.id}
                  row={row}
                  className={rowClassName?.(row.original)}
                />
              ))
          )
        ) : (
          <TableRow>
            <TableCell colSpan={columns.length} className="h-24 text-center">
              No results.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border">
        {enableDragging ? (
          <DndContext
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={handleDragEnd}
            sensors={sensors}
            id={sortableId}
          >
            {TableContent}
          </DndContext>
        ) : (
          TableContent
        )}
      </div>

      <DataTablePagination table={table} />
    </div>
  )
}
