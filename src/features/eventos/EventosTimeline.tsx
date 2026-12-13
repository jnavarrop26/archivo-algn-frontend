import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { formatDateTime, formatDay, formatTime } from '../../shared/format.ts'
import { useAsync } from '../../shared/useAsync.ts'
import { useTransientMessage } from '../../shared/useTransientMessage.ts'
import { usePermissions } from '../usuarios/permissions.ts'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace'
import {
  CalendarIcon,
  EditIcon,
  PlusIcon,
  ScaleIcon,
  TrashIcon,
  UsersIcon,
} from '../../shared/ui/icons.tsx'
import { closeDialogOf } from '../../shared/ui/dialog.ts'
import { ModalDialog } from '../../shared/ui/ModalDialog.tsx'
import { EventoFormDialog } from './EventoFormDialog.tsx'
import { TIPO_LABELS, type EventoInput, type ExpedienteEvento, type TipoEvento } from './model.ts'
import { eventoRepository } from './repository.ts'

type Editing = { mode: 'create' } | { mode: 'edit'; evento: ExpedienteEvento }

function TipoBadge({ tipo }: { tipo: TipoEvento }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm font-semibold text-primary">
      {tipo === 'AUDIENCIA' ? (
        <ScaleIcon width={16} height={16} />
      ) : (
        <UsersIcon width={16} height={16} />
      )}
      {TIPO_LABELS[tipo]}
    </span>
  )
}

function ConfirmDelete({
  evento,
  onConfirm,
  onClose,
}: {
  evento: ExpedienteEvento
  onConfirm: () => Promise<void>
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  async function confirm() {
    setBusy(true)
    setFailed(false)
    try {
      await onConfirm()
      closeDialogOf(ref.current)
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <ModalDialog labelledBy="confirmar-eliminar-titulo" onClose={onClose} busy={busy}>
      <div ref={ref}>
        <h2 id="confirmar-eliminar-titulo" className="text-2xl font-semibold text-primary">
          Eliminar evento
        </h2>
        <p className="mt-3">
          ¿Desea eliminar «{evento.titulo}»? Esta acción no se puede deshacer.
        </p>
        {failed && (
          <p role="alert" className="mt-3 font-semibold text-destructive">
            No se pudo eliminar el evento. Intente de nuevo.
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            autoFocus
            variant="outline"
            disabled={busy}
            onClick={(e) => closeDialogOf(e.currentTarget)}
          >
            Cancelar
          </Button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            aria-busy={busy}
            className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center justify-center rounded-control bg-destructive px-4 font-semibold text-white transition-colors duration-150 hover:bg-destructive/90 active:scale-[0.97] disabled:opacity-50"
          >
            {busy ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </div>
    </ModalDialog>
  )
}

interface Props {
  expedienteId: string
}

type Phase = 'done' | 'next' | 'upcoming'

const PHASE_BADGE: Record<Phase, string> = {
  done: 'border border-transparent bg-secondary text-secondary-foreground',
  next: 'border border-transparent bg-primary text-primary-foreground',
  upcoming: 'border border-border bg-background text-foreground',
}

const PHASE_LABEL: Record<Phase, string> = {
  done: 'Realizada',
  next: 'Siguiente evento',
  upcoming: 'Próxima',
}

/** Trace status per phase: the next event shimmers, future ones are dimmed, done ones are plain. */
const PHASE_STATUS: Record<Phase, 'running' | 'pending' | undefined> = {
  done: undefined,
  next: 'running',
  upcoming: 'pending',
}

function StepIcon({ tipo }: { tipo: TipoEvento }) {
  return tipo === 'AUDIENCIA' ? <ScaleIcon /> : <UsersIcon />
}

/** Local calendar day key (yyyy-mm-dd) used to group events. */
function dayKey(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function EventosTimeline({ expedienteId }: Props) {
  const { can } = usePermissions()
  const canCreate = can('eventos.crear')
  const canEdit = can('eventos.editar')
  const canDelete = can('eventos.eliminar')
  const loadEventos = useCallback(() => eventoRepository.listByExpediente(expedienteId), [expedienteId])
  const { state, retry, refresh } = useAsync(loadEventos)
  // `undefined` = nothing chosen yet (default to the next event); `null` = all collapsed.
  const [openId, setOpenId] = useState<string | null | undefined>(undefined)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [deleting, setDeleting] = useState<ExpedienteEvento | null>(null)
  const [feedback, announce] = useTransientMessage()
  const [now] = useState(() => Date.now())
  // The entrance choreography plays once; later edits must not re-trigger delays.
  const [entered, setEntered] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const triggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map())

  /** Chronological order: the list reads top to bottom as the case progresses. */
  const steps = useMemo(() => {
    if (state.status !== 'ready') return []
    return [...state.data].sort((a, b) => a.fechaHora.localeCompare(b.fechaHora))
  }, [state])

  const nextId = useMemo(
    () => steps.find((e) => new Date(e.fechaHora).getTime() >= now)?.id,
    [steps, now],
  )

  const phaseOf = (e: ExpedienteEvento): Phase =>
    e.id === nextId ? 'next' : new Date(e.fechaHora).getTime() >= now ? 'upcoming' : 'done'

  /** Consecutive events sharing a calendar day, with their global step index. */
  const days = useMemo(() => {
    const groups: { key: string; iso: string; items: { evento: ExpedienteEvento; index: number }[] }[] = []
    steps.forEach((evento, index) => {
      const key = dayKey(evento.fechaHora)
      const last = groups[groups.length - 1]
      if (last && last.key === key) last.items.push({ evento, index })
      else groups.push({ key, iso: evento.fechaHora, items: [{ evento, index }] })
    })
    return groups
  }, [steps])

  // Entrance stagger, capped so long timelines stay quick.
  const total = Math.min(Math.max(steps.length - 1, 0) * 70, 700)

  useEffect(() => {
    if (steps.length === 0 || entered) return
    const id = window.setTimeout(() => setEntered(true), total + 400)
    return () => window.clearTimeout(id)
  }, [steps.length, total, entered])

  const expandedId =
    openId === undefined
      ? (nextId ?? steps[steps.length - 1]?.id)
      : openId !== null && steps.some((e) => e.id === openId)
        ? openId
        : null

  const createdKey = useRef<string | null>(null)
  useEffect(() => {
    const id = createdKey.current
    if (!id) return
    const node = triggerRefs.current.get(id)
    if (!node) return
    createdKey.current = null
    node.scrollIntoView({ block: 'nearest' })
  }, [steps])

  /** If the trigger disappeared (e.g. deleted item), keep focus on the heading. */
  function restoreFocusIfLost() {
    requestAnimationFrame(() => {
      const active = document.activeElement
      if (!active || active === document.body) headingRef.current?.focus()
    })
  }

  async function handleSave(input: EventoInput) {
    if (editing?.mode === 'edit') {
      await eventoRepository.update(editing.evento.id, input)
    } else {
      const created = await eventoRepository.create(expedienteId, input)
      setOpenId(created.id)
      createdKey.current = created.id
    }
    announce(editing?.mode === 'edit' ? 'Evento actualizado.' : 'Evento agregado.')
    await refresh()
  }

  async function handleDelete(evento: ExpedienteEvento) {
    await eventoRepository.remove(evento.id)
    setOpenId(null)
    announce('Evento eliminado.')
    await refresh()
  }

  return (
    <section aria-labelledby="timeline-titulo">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="timeline-titulo"
          ref={headingRef}
          tabIndex={-1}
          className="flex items-center gap-2 text-2xl font-semibold outline-none focus-visible:outline-[3px]"
        >
          <CalendarIcon className="text-muted-foreground" />
          Línea de tiempo
        </h2>
        {canCreate && state.status === 'ready' && steps.length > 0 && (
          <Button type="button" onClick={() => setEditing({ mode: 'create' })}>
            <PlusIcon width={18} height={18} />
            Agregar evento
          </Button>
        )}
      </div>

      <p role="status" aria-live="polite" className="mt-2 min-h-6 text-sm font-semibold text-success">
        {feedback}
      </p>

      <div className="mt-2">
        {state.status === 'loading' && (
          <div role="status" aria-live="polite" className="flex flex-col gap-3">
            <span className="sr-only">Cargando línea de tiempo</span>
            <Skeleton className="h-5 w-40 motion-reduce:animate-none" />
            <Skeleton className="h-11 motion-reduce:animate-none" />
            <Skeleton className="h-11 motion-reduce:animate-none" />
            <Skeleton className="h-11 motion-reduce:animate-none" />
          </div>
        )}

        {state.status === 'error' && (
          <div role="alert" className="text-destructive">
            <p className="font-semibold">No se pudo cargar la línea de tiempo.</p>
            <Button type="button" variant="outline" className="mt-2" onClick={retry}>
              Reintentar
            </Button>
          </div>
        )}

        {state.status === 'ready' && steps.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-card p-8 text-center">
            <p className="text-muted-foreground">
              Aún no hay reuniones ni audiencias registradas para este expediente.
            </p>
            {canCreate && (
              <Button type="button" onClick={() => setEditing({ mode: 'create' })}>
                <PlusIcon width={18} height={18} />
                Agregar el primer evento
              </Button>
            )}
          </div>
        )}

        {state.status === 'ready' && steps.length > 0 && (
          <ol aria-label="Pasos del expediente" className="flex flex-col gap-5 rounded-card border border-border bg-card p-4">
            {days.map((day) => (
              <li key={day.key}>
                <h3 className="text-sm font-semibold text-muted-foreground first-letter:uppercase">
                  <time dateTime={day.key}>{formatDay(day.iso)}</time>
                </h3>
                <ol className="mt-1 flex flex-col">
                  {day.items.map(({ evento: e, index: i }) => {
                    const phase = phaseOf(e)
                    const isOpen = e.id === expandedId
                    const delay = entered || steps.length < 2 ? 0 : Math.round((total * i) / (steps.length - 1))
                    return (
                      <li key={e.id} className="step-in" style={{ '--d': `${delay}ms` } as CSSProperties}>
                        <Trace>
                          <TraceCollapsible
                            open={isOpen}
                            onOpenChange={(next) => setOpenId(next ? e.id : null)}
                          >
                            <TraceCollapsibleTrigger
                              ref={(node) => {
                                if (node) triggerRefs.current.set(e.id, node)
                                else triggerRefs.current.delete(e.id)
                              }}
                              aria-current={phase === 'next' ? 'step' : undefined}
                              aria-label={`Paso ${i + 1} de ${steps.length}: ${e.titulo}, ${TIPO_LABELS[e.tipo]}, ${PHASE_LABEL[phase].toLowerCase()}, ${formatDateTime(e.fechaHora)}`}
                              className="min-h-11 w-full py-2"
                            >
                              <TraceLine status={PHASE_STATUS[phase]} className="text-base">
                                <TraceIcon>
                                  <StepIcon tipo={e.tipo} />
                                </TraceIcon>
                                <TraceTitle className={`font-semibold ${phase === 'done' ? 'text-foreground' : ''}`}>
                                  {e.titulo}
                                </TraceTitle>
                                <TraceDescription className="text-sm">
                                  <time dateTime={e.fechaHora}>{formatTime(e.fechaHora)}</time>
                                </TraceDescription>
                              </TraceLine>
                            </TraceCollapsibleTrigger>
                            <TraceCollapsibleContent className="pb-2 text-foreground">
                              <div className="flex flex-wrap items-center gap-2">
                                <TipoBadge tipo={e.tipo} />
                                <span
                                  className={`rounded-full px-3 py-1 text-sm font-medium ${PHASE_BADGE[phase]}`}
                                >
                                  {PHASE_LABEL[phase]}
                                </span>
                              </div>
                              <p className="mt-2 text-sm text-muted-foreground">
                                <time dateTime={e.fechaHora}>{formatDateTime(e.fechaHora)}</time>
                                {e.lugar ? ` · ${e.lugar}` : ''}
                              </p>
                              {e.notas && <p className="mt-3 break-words whitespace-pre-line">{e.notas}</p>}
                              {(canEdit || canDelete) && (
                              <div className="mt-4 flex flex-wrap gap-2">
                                {canEdit && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  aria-label={`Editar evento: ${e.titulo}`}
                                  onClick={() => setEditing({ mode: 'edit', evento: e })}
                                >
                                  <EditIcon width={18} height={18} />
                                  Editar
                                </Button>
                                )}
                                {canDelete && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  aria-label={`Eliminar evento: ${e.titulo}`}
                                  onClick={() => setDeleting(e)}
                                >
                                  <TrashIcon width={18} height={18} />
                                  Eliminar
                                </Button>
                                )}
                              </div>
                              )}
                            </TraceCollapsibleContent>
                          </TraceCollapsible>
                        </Trace>
                      </li>
                    )
                  })}
                </ol>
              </li>
            ))}
          </ol>
        )}
      </div>

      {editing && (
        <EventoFormDialog
          evento={editing.mode === 'edit' ? editing.evento : undefined}
          onSubmit={handleSave}
          onClose={() => {
            setEditing(null)
            restoreFocusIfLost()
          }}
        />
      )}
      {deleting && (
        <ConfirmDelete
          evento={deleting}
          onConfirm={() => handleDelete(deleting)}
          onClose={() => {
            setDeleting(null)
            restoreFocusIfLost()
          }}
        />
      )}
    </section>
  )
}
