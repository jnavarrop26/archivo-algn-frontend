import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from '@/components/ui/pagination'
import { ChevronLeftIcon, ChevronRightIcon } from './icons.tsx'

type PageItem = number | 'ellipsis-start' | 'ellipsis-end'

/** First, last, current and its neighbours; gaps collapse into an ellipsis. */
function getPageItems(current: number, total: number): PageItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const items: PageItem[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) items.push('ellipsis-start')
  for (let p = start; p <= end; p += 1) items.push(p)
  if (end < total - 1) items.push('ellipsis-end')
  items.push(total)
  return items
}

interface Props {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function ListPagination({ page, totalPages, onPageChange }: Props) {
  const listRef = useRef<HTMLUListElement>(null)
  if (totalPages <= 1) return null

  /** Previous/next disappear at the ends, so move focus to the current page there. */
  function step(target: number) {
    onPageChange(target)
    if (target === 1 || target === totalPages) {
      requestAnimationFrame(() =>
        listRef.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus(),
      )
    }
  }

  return (
    <Pagination className="mt-4">
      <PaginationContent ref={listRef}>
        {page > 1 && (
          <PaginationItem>
            <Button type="button" variant="ghost" aria-label="Ir a la página anterior" onClick={() => step(page - 1)}>
              <ChevronLeftIcon />
              <span className="hidden sm:block">Anterior</span>
            </Button>
          </PaginationItem>
        )}
        {getPageItems(page, totalPages).map((item) => (
          <PaginationItem key={item}>
            {typeof item === 'number' ? (
              <Button
                type="button"
                variant={item === page ? 'outline' : 'ghost'}
                size="icon-lg"
                aria-current={item === page ? 'page' : undefined}
                aria-label={`Ir a la página ${item}`}
                onClick={() => onPageChange(item)}
              >
                {item}
              </Button>
            ) : (
              <PaginationEllipsis />
            )}
          </PaginationItem>
        ))}
        {page < totalPages && (
          <PaginationItem>
            <Button type="button" variant="ghost" aria-label="Ir a la página siguiente" onClick={() => step(page + 1)}>
              <span className="hidden sm:block">Siguiente</span>
              <ChevronRightIcon />
            </Button>
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  )
}
