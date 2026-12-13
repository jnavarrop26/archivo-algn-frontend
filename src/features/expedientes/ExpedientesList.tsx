import { formatDate, formatDateTime } from '../../shared/format.ts'
import type { AsyncState } from '../../shared/useAsync.ts'
import { useTransientMessage } from '../../shared/useTransientMessage.ts'
import { CalendarIcon, CopyIcon, FileIcon, MoreHorizontalIcon, UsersIcon } from '../../shared/ui/icons.tsx'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TIPO_LABELS, type ExpedienteEvento } from '../eventos/model.ts'
import { Badge } from '@/components/ui/badge'
import { EstadoBadge } from './EstadoBadge.tsx'
import { buildNfcUrl, CLASIFICACION_LABELS, formatUbicacion, type Expediente } from './model.ts'
import { SortHeader, type SortDirection } from '../../shared/ui/SortHeader.tsx'

export type SortKey = 'radicado' | 'updatedAt'

interface Props {
  /** Rows of the current page. */
  items: Expediente[]
  /** Total rows after filtering (all pages). */
  total: number
  sortKey: SortKey
  sortDirection: SortDirection
  onSort: (key: SortKey) => void
  onOpenDocumentos: (expediente: Expediente) => void
  /** Only passed to roles allowed to assign users. */
  onAssign?: (expediente: Expediente) => void
  onOpenTimeline: (expediente: Expediente) => void
  proximos: AsyncState<Record<string, ExpedienteEvento>>
}

function ProximoEvento({ proximos, expedienteId }: { proximos: Props['proximos']; expedienteId: string }) {
  // Never claim there are no events unless the request actually succeeded.
  if (proximos.status === 'loading') return <span className="text-muted-foreground">Cargando…</span>
  if (proximos.status === 'error') return <span className="text-destructive">No disponible</span>
  const evento = proximos.data[expedienteId]
  if (!evento) return <span className="text-muted-foreground">Sin eventos próximos</span>
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <CalendarIcon width={16} height={16} className="shrink-0 text-foreground" />
      <span>
        <span className="font-semibold">{TIPO_LABELS[evento.tipo]}</span>
        {': '}
        <time dateTime={evento.fechaHora}>{formatDateTime(evento.fechaHora)}</time>
      </span>
    </span>
  )
}

export function ExpedientesList({ items, total, sortKey, sortDirection, onSort, onOpenDocumentos, onOpenTimeline, onAssign, proximos }: Props) {
  const [copyMessage, announceCopy] = useTransientMessage(3000)

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text)
      announceCopy(done)
    } catch {
      announceCopy('No se pudo copiar al portapapeles.')
    }
  }

  return (
    <>
      <p role="status" aria-live="polite" className="min-h-6 text-sm font-semibold text-success">
        {copyMessage}
      </p>
      {/* Table: tablet and up */}
      <div className="hidden overflow-x-auto border-y border-border bg-card md:block">
        <Table className="text-base">
          <TableCaption className="pb-4">Lista de expedientes.</TableCaption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SortHeader
                label="Radicado"
                column="radicado"
                {...{ sortKey, sortDirection, onSort }}
              />
              <TableHead scope="col">
                Cliente
              </TableHead>
              <TableHead scope="col">
                Clasificación
              </TableHead>
              <TableHead scope="col">
                Ubicación
              </TableHead>
              <TableHead scope="col">
                Estado
              </TableHead>
              <SortHeader
                label="Actualizado"
                column="updatedAt"
                {...{ sortKey, sortDirection, onSort }}
              />
              <TableHead scope="col">
                Próximo evento
              </TableHead>
              <TableHead scope="col">
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((e) => (
              <TableRow key={e.id} className="hover:bg-accent">
                <TableHead scope="row" className="py-3 font-mono text-sm font-bold">
                  {e.radicado}
                </TableHead>
                <TableCell className="py-3">{e.cliente}</TableCell>
                <TableCell className="py-3">
                  <Badge variant="outline">{CLASIFICACION_LABELS[e.clasificacion]}</Badge>
                </TableCell>
                <TableCell className="py-3">
                  {formatUbicacion(e)}
                </TableCell>
                <TableCell className="py-3">
                  <EstadoBadge estado={e.estado} />
                </TableCell>
                <TableCell className="py-3">
                  <time dateTime={e.updatedAt}>{formatDate(e.updatedAt)}</time>
                </TableCell>
                <TableCell className="py-3">
                  <ProximoEvento proximos={proximos} expedienteId={e.id} />
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-lg"
                          aria-label={`Acciones del expediente ${e.radicado}`}
                        />
                      }
                    >
                      <MoreHorizontalIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-auto min-w-60">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="text-sm">Expediente {e.radicado}</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => onOpenTimeline(e)}>
                          <CalendarIcon width={18} height={18} />
                          Ver línea de tiempo
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onOpenDocumentos(e)}>
                          <FileIcon width={18} height={18} />
                          Ver documentos
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                      <DropdownMenuSeparator />
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="text-sm">Copiar</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => void copy(e.radicado, 'Radicado copiado.')}>
                          <CopyIcon width={18} height={18} />
                          Copiar radicado
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => void copy(buildNfcUrl(e.id), 'Enlace NFC copiado.')}>
                          <CopyIcon width={18} height={18} />
                          Copiar enlace NFC
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                      {onAssign && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuGroup>
                            <DropdownMenuLabel className="text-sm">Administrar</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => onAssign(e)}>
                              <UsersIcon width={18} height={18} />
                              Asignar usuarios
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={8}>
                Mostrando {items.length} de {total} {total === 1 ? 'expediente' : 'expedientes'}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      {/* Stacked cards: small screens */}
      <ul className="flex flex-col gap-3 md:hidden" aria-label="Lista de expedientes">
        {items.map((e) => (
          <li
            key={e.id}
            className="rounded-card border border-border bg-card p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-mono text-sm font-bold">{e.radicado}</p>
              <EstadoBadge estado={e.estado} />
            </div>
            <p className="mt-2 font-semibold">{e.cliente}</p>
            <p className="mt-1">
              <Badge variant="outline">{CLASIFICACION_LABELS[e.clasificacion]}</Badge>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatUbicacion(e)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Actualizado: <time dateTime={e.updatedAt}>{formatDate(e.updatedAt)}</time>
            </p>
            <p className="mt-2">
              <ProximoEvento proximos={proximos} expedienteId={e.id} />
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <Button
                type="button"
                onClick={() => onOpenDocumentos(e)}
                className="w-full"
                aria-label={`Ver documentos del expediente ${e.radicado}`}
              >
                <FileIcon width={18} height={18} />
                Ver documentos
              </Button>
              <Button
                type="button"
                onClick={() => onOpenTimeline(e)}
                variant="outline"
                className="w-full"
                aria-label={`Ver línea de tiempo del expediente ${e.radicado}`}
              >
                <CalendarIcon width={18} height={18} />
                Línea de tiempo
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
