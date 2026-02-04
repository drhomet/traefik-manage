import { type Column } from '@tanstack/react-table'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowUp01Icon, ArrowDown01Icon, SortingAZ02Icon } from '@hugeicons/core-free-icons'

interface DataTableColumnHeaderProps<TData, TValue>
  extends React.HTMLAttributes<HTMLDivElement> {
  column: Column<TData, TValue>
  title: string
}

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return <div className={cn(className)}>{title}</div>
  }

  return (
    <div className={cn('flex items-center space-x-2', className)}>
      <Button
        variant="ghost"
        size="sm"
        className="-ml-3 h-8 data-[state=open]:bg-accent"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        <span>{title}</span>
        {column.getIsSorted() === 'desc' ? (
          <HugeiconsIcon icon={ArrowDown01Icon} className="ml-2 size-4" />
        ) : column.getIsSorted() === 'asc' ? (
          <HugeiconsIcon icon={ArrowUp01Icon} className="ml-2 size-4" />
        ) : (
          <HugeiconsIcon icon={SortingAZ02Icon} className="ml-2 size-4" />
        )}
      </Button>
    </div>
  )
}
