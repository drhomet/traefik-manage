// Re-export all data-table components
export { DataTable } from './data-table/data-table'
export { DataTableColumnHeader } from './data-table/column-header'
export {
  DataTableRowActions,
  createEditAction,
  createDeleteAction,
} from './data-table/row-actions'

type DataItem = {
  id: number
  header: string
  type: string
  status: string
  target: string
  limit: string
  reviewer: string
}
