import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '../../shared/format.ts'
import type { AsyncState } from '../../shared/useAsync.ts'
import { CLASIFICACION_LABELS, type Expediente } from '../expedientes/model.ts'
import { AsyncSection } from './AsyncSection.tsx'

const MAX_ROWS = 10

/** Compact table of expedientes; the radicado opens the timeline. */
export function ExpedientesTable({
  items,
  caption,
  onOpenTimeline,
}: {
  items: Expediente[]
  caption: string
  onOpenTimeline: (id: string) => void
}) {
  return (
    <Table className="text-base">
      <caption className="sr-only">{caption}</caption>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead scope="col">Radicado</TableHead>
          <TableHead scope="col">Cliente</TableHead>
          <TableHead scope="col">Clasificación</TableHead>
          <TableHead scope="col">Actualizado</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((e) => (
          <TableRow key={e.id} className="hover:bg-accent">
            <TableHead scope="row" className="py-1 font-normal">
              <Button
                type="button"
                variant="link"
                className="px-0 font-mono text-sm font-bold"
                aria-label={`Ver línea de tiempo del expediente ${e.radicado}`}
                onClick={() => onOpenTimeline(e.id)}
              >
                {e.radicado}
              </Button>
            </TableHead>
            <TableCell className="py-3">{e.cliente}</TableCell>
            <TableCell className="py-3">
              <Badge variant="outline">{CLASIFICACION_LABELS[e.clasificacion]}</Badge>
            </TableCell>
            <TableCell className="py-3 text-muted-foreground">
              <time dateTime={e.updatedAt}>{formatDate(e.updatedAt)}</time>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function MisExpedientes({
  state,
  retry,
  onOpenTimeline,
  onVerTodos,
}: {
  state: AsyncState<Expediente[]>
  retry: () => void
  onOpenTimeline: (id: string) => void
  onVerTodos: () => void
}) {
  return (
    <AsyncSection
      title="Mis expedientes"
      state={state}
      retry={retry}
      subject="sus expedientes"
      isEmpty={(items) => items.length === 0}
      emptyMessage="Aún no tiene expedientes asignados."
      skeletonRows={4}
      action={
        <Button type="button" variant="link" onClick={onVerTodos}>
          Ver todos
        </Button>
      }
    >
      {(items) => (
        <ExpedientesTable
          items={[...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, MAX_ROWS)}
          caption="Expedientes asignados, los más recientes primero."
          onOpenTimeline={onOpenTimeline}
        />
      )}
    </AsyncSection>
  )
}
