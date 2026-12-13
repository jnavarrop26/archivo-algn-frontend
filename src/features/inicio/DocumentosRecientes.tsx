import { formatBytes, formatDate } from '../../shared/format.ts'
import type { AsyncState } from '../../shared/useAsync.ts'
import { UserAvatar } from '../usuarios/UserAvatar.tsx'
import type { DocumentoReciente } from '../documentos/repository.ts'
import { Button } from '@/components/ui/button'
import { AsyncSection } from './AsyncSection.tsx'

export function DocumentosRecientes({
  state,
  retry,
  onOpenDocumentos,
}: {
  state: AsyncState<DocumentoReciente[]>
  retry: () => void
  onOpenDocumentos: (expedienteId: string) => void
}) {
  return (
    <AsyncSection
      title="Documentos recientes"
      state={state}
      retry={retry}
      subject="los documentos recientes"
      isEmpty={(items) => items.length === 0}
      emptyMessage="Aún no hay documentos cargados en sus expedientes."
    >
      {(items) => (
        <ul className="flex flex-col divide-y divide-border">
          {items.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
              <div className="min-w-0">
                <Button
                  type="button"
                  variant="link"
                  className="h-auto min-h-11 max-w-full justify-start px-0 text-left break-all whitespace-normal"
                  onClick={() => onOpenDocumentos(d.expedienteId)}
                  aria-label={`${d.nombre}, expediente ${d.radicado}. Abrir documentos.`}
                >
                  {d.nombre}
                </Button>
                <p className="text-sm text-muted-foreground">
                  <span className="font-mono">{d.radicado}</span> · {formatBytes(d.tamano)} ·{' '}
                  <time dateTime={d.createdAt}>{formatDate(d.createdAt)}</time>
                </p>
              </div>
              <UserAvatar nombre={d.subidoPorNombre} size="sm" />
            </li>
          ))}
        </ul>
      )}
    </AsyncSection>
  )
}
