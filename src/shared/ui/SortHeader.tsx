import { TableHead } from '@/components/ui/table'
import { ChevronDownIcon, ChevronUpIcon, SortIcon } from './icons.tsx'

export type SortDirection = 'asc' | 'desc'

interface Props<K extends string> {
  label: string
  column: NoInfer<K>
  sortKey: K
  sortDirection: SortDirection
  onSort: (key: K) => void
  align?: 'left' | 'right'
}

/** Table column header that toggles sorting and exposes it through `aria-sort`. */
export function SortHeader<K extends string>({
  label,
  column,
  sortKey,
  sortDirection,
  onSort,
  align = 'left',
}: Props<K>) {
  const active = column === sortKey
  const ariaSort = active ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'
  const Icon = !active ? SortIcon : sortDirection === 'asc' ? ChevronUpIcon : ChevronDownIcon

  return (
    <TableHead scope="col" aria-sort={ariaSort} className={align === 'right' ? 'text-right' : 'text-left'}>
      <button
        type="button"
        onClick={() => onSort(column)}
        className="-mx-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 font-semibold transition-colors duration-200 hover:bg-accent"
      >
        {label}
        <Icon width={16} height={16} className={active ? undefined : 'text-muted-foreground'} />
      </button>
    </TableHead>
  )
}
