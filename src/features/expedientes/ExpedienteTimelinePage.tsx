import { VIEW_PATHS } from '../../app/navigation.ts'
import { PageBreadcrumb } from '../../shared/ui/PageBreadcrumb.tsx'
import { formatDate } from '../../shared/format.ts'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ArrowLeftIcon, FileIcon, NfcIcon } from '../../shared/ui/icons.tsx'
import { EventosTimeline } from '../eventos/EventosTimeline.tsx'
import { EstadoBadge } from './EstadoBadge.tsx'
import { NfcTag } from './NfcTag.tsx'
import { useCallback } from 'react'
import { useAsync } from '../../shared/useAsync.ts'
import { formatUbicacion } from './model.ts'
import { expedienteRepository } from './repository.ts'

/** Dedicated page with the step-by-step timeline of a single expediente. */
export function ExpedienteTimelinePage({
  expedienteId,
  onBack,
  onOpenDocumentos,
}: {
  expedienteId: string
  onBack: () => void
  onOpenDocumentos: (id: string) => void
}) {
  const load = useCallback(() => expedienteRepository.getById(expedienteId), [expedienteId])
  const { state, retry } = useAsync(load)

  const backButton = (
    <Button type="button" onClick={onBack} variant="outline" className="mb-4">
      <ArrowLeftIcon width={18} height={18} />
      Volver a expedientes
    </Button>
  )

  if (state.status === 'loading') {
    return (
      <section aria-label="Línea de tiempo del expediente">
        {backButton}
        <div role="status" aria-live="polite" className="flex flex-col gap-3">
          <span className="sr-only">Cargando expediente</span>
          <Skeleton className="h-16 motion-reduce:animate-none" />
          <Skeleton className="h-40 motion-reduce:animate-none" />
        </div>
      </section>
    )
  }

  if (state.status === 'error') {
    return (
      <section aria-label="Línea de tiempo del expediente">
        {backButton}
        <div role="alert" className="rounded-card border border-destructive/50 bg-card p-6 text-destructive">
          <p className="font-semibold">No se pudo cargar el expediente.</p>
          <Button type="button" onClick={retry} variant="outline" className="mt-3">
            Reintentar
          </Button>
        </div>
      </section>
    )
  }

  const expediente = state.data
  if (!expediente) {
    return (
      <section aria-label="Línea de tiempo del expediente">
        {backButton}
        <p role="alert" className="text-destructive">No se encontró el expediente solicitado.</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="timeline-expediente-titulo">
      <PageBreadcrumb
        items={[{ label: 'Expedientes', to: VIEW_PATHS.expedientes }, { label: expediente.radicado }]}
      />

      <p className="font-mono text-sm font-bold text-muted-foreground">{expediente.radicado}</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="timeline-expediente-titulo" className="text-4xl font-semibold text-primary">
          Línea de tiempo de {expediente.cliente}
        </h1>
        <Button type="button" variant="outline" onClick={() => onOpenDocumentos(expediente.id)}>
          <FileIcon width={18} height={18} />
          Ver documentos
        </Button>
      </div>

      <dl className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <div className="flex items-center gap-2">
          <dt className="font-semibold">Estado</dt>
          <dd><EstadoBadge estado={expediente.estado} /></dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="font-semibold">Ubicación</dt>
          <dd>{formatUbicacion(expediente)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="font-semibold">Creado</dt>
          <dd><time dateTime={expediente.createdAt}>{formatDate(expediente.createdAt)}</time></dd>
        </div>
      </dl>
      <p className="mt-2 max-w-prose text-muted-foreground">{expediente.descripcion}</p>

      <div className="mt-8">
        <EventosTimeline expedienteId={expediente.id} />
      </div>

      <section aria-labelledby="nfc-titulo" className="mt-10 max-w-2xl">
        <h2 id="nfc-titulo" className="flex items-center gap-2 text-2xl font-semibold">
          <NfcIcon className="text-muted-foreground" />
          Etiqueta NFC
        </h2>
        <div className="mt-3">
          <NfcTag expedienteId={expediente.id} />
        </div>
      </section>
    </section>
  )
}
