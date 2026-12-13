import { useId, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { AsyncState } from '../../shared/useAsync.ts'

interface Props<T> {
  title: string
  state: AsyncState<T>
  retry: () => void
  /** Plain-language name used in the loading message, e.g. "los expedientes". */
  subject: string
  isEmpty: (data: T) => boolean
  emptyMessage: string
  /** Optional link/button aligned with the heading. */
  action?: ReactNode
  skeletonRows?: number
  children: (data: T) => ReactNode
}

/** A titled block of the home page with loading, error and empty states. */
export function AsyncSection<T>({
  title,
  state,
  retry,
  subject,
  isEmpty,
  emptyMessage,
  action,
  skeletonRows = 3,
  children,
}: Props<T>) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="rounded-[5px] border border-border p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="text-2xl font-semibold">
          {title}
        </h2>
        {state.status === 'ready' && !isEmpty(state.data) ? action : null}
      </div>

      <div className="mt-3">
        {state.status === 'loading' && (
          <div role="status" aria-live="polite" className="flex flex-col gap-2">
            <span className="sr-only">Cargando {subject}</span>
            {Array.from({ length: skeletonRows }, (_, i) => (
              <Skeleton key={i} className="h-11 motion-reduce:animate-none" />
            ))}
          </div>
        )}

        {state.status === 'error' && (
          <div role="alert" className="rounded-card border border-destructive/50 bg-card p-4 text-destructive">
            <p className="font-semibold">No se pudo cargar esta sección.</p>
            <Button type="button" onClick={retry} variant="outline" className="mt-3">
              Reintentar
            </Button>
          </div>
        )}

        {state.status === 'ready' &&
          (isEmpty(state.data) ? (
            <p className="rounded-card border border-dashed border-border p-4 text-muted-foreground">
              {emptyMessage}
            </p>
          ) : (
            children(state.data)
          ))}
      </div>
    </section>
  )
}
