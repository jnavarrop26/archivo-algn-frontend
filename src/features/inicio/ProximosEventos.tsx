import { Trace, TraceDescription, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace'
import { formatDateTime } from '../../shared/format.ts'
import type { AsyncState } from '../../shared/useAsync.ts'
import { ScaleIcon, UsersIcon } from '../../shared/ui/icons.tsx'
import { TIPO_LABELS, type EventoProximo } from '../eventos/model.ts'
import { AsyncSection } from './AsyncSection.tsx'

export function ProximosEventos({
  state,
  retry,
  onOpenTimeline,
}: {
  state: AsyncState<EventoProximo[]>
  retry: () => void
  onOpenTimeline: (expedienteId: string) => void
}) {
  return (
    <AsyncSection
      title="Próximos eventos"
      state={state}
      retry={retry}
      subject="los próximos eventos"
      isEmpty={(items) => items.length === 0}
      emptyMessage="No hay reuniones ni audiencias programadas."
    >
      {(items) => (
        <ul className="flex flex-col">
          {items.map((e) => (
            <li key={e.id}>
              <Trace>
                <button
                  type="button"
                  className="flex min-h-11 items-center rounded-md text-left"
                  aria-label={`${TIPO_LABELS[e.tipo]}: ${e.titulo}, expediente ${e.radicado}, ${formatDateTime(e.fechaHora)}. Abrir línea de tiempo.`}
                  onClick={() => onOpenTimeline(e.expedienteId)}
                >
                  <TraceLine>
                    <TraceIcon>{e.tipo === 'AUDIENCIA' ? <ScaleIcon /> : <UsersIcon />}</TraceIcon>
                    <TraceTitle>{e.titulo}</TraceTitle>
                    <TraceDescription>
                      <span className="font-mono">{e.radicado}</span> ·{' '}
                      <time dateTime={e.fechaHora}>{formatDateTime(e.fechaHora)}</time>
                    </TraceDescription>
                  </TraceLine>
                </button>
              </Trace>
            </li>
          ))}
        </ul>
      )}
    </AsyncSection>
  )
}
