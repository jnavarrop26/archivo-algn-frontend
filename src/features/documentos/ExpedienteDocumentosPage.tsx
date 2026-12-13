import { useCallback, useId, useMemo, useState } from 'react'
import { VIEW_PATHS } from '../../app/navigation.ts'
import { PageBreadcrumb } from '../../shared/ui/PageBreadcrumb.tsx'
import { normalize } from '../../shared/text.ts'
import { useAsync } from '../../shared/useAsync.ts'
import {
  CLASIFICACION_LABELS,
  CLASIFICACIONES,
  formatUbicacion,
  SIN_CATEGORIA_LABEL,
  TIPO_DOCUMENTO_LABELS,
} from '../expedientes/model.ts'
import { formatDate } from '../../shared/format.ts'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowLeftIcon, CalendarIcon, InboxIcon, SearchIcon } from '../../shared/ui/icons.tsx'
import { EstadoBadge } from '../expedientes/EstadoBadge.tsx'
import { usePermissions } from '../usuarios/permissions.ts'
import { DocumentosTable } from './DocumentosTable.tsx'
import { SubirDocumento } from './SubirDocumento.tsx'
import { documentoRepository } from './repository.ts'

/** Dedicated page with the documents of a single expediente, in table format. */
export function ExpedienteDocumentosPage({
  expedienteId,
  onBack,
  onOpenTimeline,
}: {
  expedienteId: string
  onBack: () => void
  onOpenTimeline: (id: string) => void
}) {
  const load = useCallback(() => documentoRepository.getByExpediente(expedienteId), [expedienteId])
  const { state, retry, refresh } = useAsync(load)
  const { can } = usePermissions()
  const [query, setQuery] = useState('')
  const searchId = useId()
  const categoriaFilterId = useId()
  /** '' = all, 'SIN' = documents without category, otherwise a classification code. */
  const [categoria, setCategoria] = useState('')

  const group = state.status === 'ready' ? state.data : null

  const visibles = useMemo(() => {
    if (!group) return []
    const q = normalize(query.trim())
    return group.documentos
      .filter((d) => categoria === '' || (categoria === 'SIN' ? d.categoria === null : d.categoria === categoria))
      .filter((d) => q === '' || normalize(`${d.nombre} ${TIPO_DOCUMENTO_LABELS[d.tipo]}`).includes(q))
  }, [group, query, categoria])

  /** Document count per category, only for categories the expediente actually has. */
  const categorias = useMemo(() => {
    const counts = new Map<string, number>()
    for (const d of group?.documentos ?? []) {
      const key = d.categoria ?? 'SIN'
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return [...CLASIFICACIONES, 'SIN' as const]
      .filter((key) => counts.has(key))
      .map((key) => ({
        key,
        label: key === 'SIN' ? SIN_CATEGORIA_LABEL : CLASIFICACION_LABELS[key],
        count: counts.get(key) ?? 0,
      }))
  }, [group])

  const categoriaItems = useMemo(
    () => [
      { value: '', label: `Todas (${group?.documentos.length ?? 0})` },
      ...categorias.map((c) => ({ value: c.key as string, label: `${c.label} (${c.count})` })),
    ],
    [categorias, group],
  )

  const backButton = (
    <Button type="button" onClick={onBack} variant="outline" className="mb-4">
      <ArrowLeftIcon width={18} height={18} />
      Volver a documentos
    </Button>
  )

  if (state.status === 'loading') {
    return (
      <section aria-label="Documentos del expediente">
        {backButton}
        <div role="status" aria-live="polite" className="flex flex-col gap-3">
          <span className="sr-only">Cargando documentos</span>
          <Skeleton className="h-16 motion-reduce:animate-none" />
          <Skeleton className="h-40 motion-reduce:animate-none" />
        </div>
      </section>
    )
  }

  if (state.status === 'error') {
    return (
      <section aria-label="Documentos del expediente">
        {backButton}
        <div role="alert" className="rounded-card border border-destructive/50 bg-card p-6 text-destructive">
          <p className="font-semibold">No se pudieron cargar los documentos.</p>
          <Button type="button" onClick={retry} variant="outline" className="mt-3">
            Reintentar
          </Button>
        </div>
      </section>
    )
  }

  if (!group) {
    return (
      <section aria-label="Documentos del expediente">
        {backButton}
        <p role="alert" className="text-destructive">No se encontró el expediente solicitado.</p>
      </section>
    )
  }

  const { expediente, documentos } = group

  return (
    <section aria-labelledby="docs-expediente-titulo">
      <PageBreadcrumb
        items={[{ label: 'Documentos', to: VIEW_PATHS.documentos }, { label: expediente.radicado }]}
      />

      <p className="font-mono text-sm font-bold text-muted-foreground">{expediente.radicado}</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="docs-expediente-titulo" className="text-4xl font-semibold text-primary">
          Documentos de {expediente.cliente}
        </h1>
        <Button type="button" variant="outline" onClick={() => onOpenTimeline(expediente.id)}>
          <CalendarIcon width={18} height={18} />
          Línea de tiempo
        </Button>
      </div>

      <dl className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <div className="flex items-center gap-2">
          <dt className="font-semibold">Estado</dt>
          <dd><EstadoBadge estado={expediente.estado} /></dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="font-semibold">Ubicación</dt>
          <dd>
            {formatUbicacion(expediente)}
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="font-semibold">Actualizado</dt>
          <dd><time dateTime={expediente.updatedAt}>{formatDate(expediente.updatedAt)}</time></dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="font-semibold">Total</dt>
          <dd>{documentos.length === 1 ? '1 documento' : `${documentos.length} documentos`}</dd>
        </div>
      </dl>
      <p className="mt-2 max-w-prose text-muted-foreground">{expediente.descripcion}</p>

      {can('documentos.subir') && (
        <SubirDocumento expedienteId={expediente.id} onUploaded={() => void refresh()} />
      )}

      {documentos.length > 0 && (
        <form
          role="search"
          aria-label="Filtrar documentos del expediente"
          onSubmit={(e) => e.preventDefault()}
          className="mt-6 flex max-w-3xl flex-wrap items-end gap-4"
        >
          <div className="min-w-64 flex-1">
          <label htmlFor={searchId} className="mb-1 block font-semibold">
            Buscar por nombre de documento
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
              className="pl-11"
            />
          </div>
          </div>
          <div className="w-full sm:w-64">
            <label htmlFor={categoriaFilterId} className="mb-1 block font-semibold">
              Categoría del proceso
            </label>
            <Select
              items={categoriaItems}
              value={categoria}
              onValueChange={(value) => setCategoria(value ?? '')}
            >
              <SelectTrigger id={categoriaFilterId} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {categoriaItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </form>
      )}

      <div className="mt-6">
        {/* Always mounted so that "no matches" is announced too. */}
        {documentos.length > 0 && (
          <p role="status" aria-live="polite" className="mb-3 text-sm text-muted-foreground">
            {visibles.length === 0
              ? 'Ningún documento coincide con los filtros.'
              : visibles.length === documentos.length
                ? `${documentos.length} ${documentos.length === 1 ? 'documento' : 'documentos'}`
                : `${visibles.length} de ${documentos.length} documentos`}
          </p>
        )}
        {documentos.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-card p-10 text-center">
            <InboxIcon width={40} height={40} className="text-muted-foreground" />
            <h2 className="text-2xl font-semibold">Este expediente aún no tiene documentos</h2>
          </div>
        ) : visibles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-card p-10 text-center">
            <InboxIcon width={40} height={40} className="text-muted-foreground" />
            <h2 className="text-2xl font-semibold">Ningún documento coincide</h2>
            <Button
              type="button"
              onClick={() => {
                setQuery('')
                setCategoria('')
              }}
            >
              Limpiar filtros
            </Button>
          </div>
        ) : (
          <DocumentosTable
            documentos={visibles}
            caption={`Documentos del expediente ${expediente.radicado}`}
            onDeleted={() => void refresh()}
          />
        )}
      </div>
    </section>
  )
}
