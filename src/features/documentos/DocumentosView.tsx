import { usePermissions } from '../usuarios/permissions.ts'
import { useId, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { FilterDropdown } from '../../shared/ui/FilterDropdown.tsx'
import { FileIcon, InboxIcon, SearchIcon } from '../../shared/ui/icons.tsx'
import { ESTADO_LABELS, ESTADOS, formatUbicacion, TIPO_DOCUMENTO_LABELS, type EstadoExpediente } from '../expedientes/model.ts'
import { ListPagination } from '../../shared/ui/ListPagination.tsx'
import { normalize } from '../../shared/text.ts'
import { useAsync } from '../../shared/useAsync.ts'
import { formatDate } from '../../shared/format.ts'
import { EstadoBadge } from '../expedientes/EstadoBadge.tsx'
import { documentoRepository } from './repository.ts'

type EstadoFilter = EstadoExpediente | 'TODOS'

const PAGE_SIZE = 10

const loadGroups = () => documentoRepository.listGroupedByExpediente()


export function DocumentosView({ onOpenDocumentos }: { onOpenDocumentos: (id: string) => void }) {
  const { state, retry } = useAsync(loadGroups)
  const { can } = usePermissions()
  const [query, setQuery] = useState('')
  const [estado, setEstado] = useState<EstadoFilter>('TODOS')
  const searchId = useId()
  const [pageState, setPageState] = useState({ key: '', page: 1 })

  const sections = useMemo(() => {
    if (state.status !== 'ready') return []
    const q = normalize(query.trim())
    const result = []
    for (const group of state.data) {
      if (estado !== 'TODOS' && group.expediente.estado !== estado) continue
      const expedienteMatches =
        q === '' || normalize(
          `${group.expediente.radicado} ${group.expediente.cliente} ${group.expediente.ciudad} ${group.expediente.departamento}`,
        ).includes(q)
      const documentos = expedienteMatches
        ? group.documentos
        : group.documentos.filter((d) => normalize(`${d.nombre} ${TIPO_DOCUMENTO_LABELS[d.tipo]}`).includes(q))
      if (!expedienteMatches && documentos.length === 0) continue
      result.push({ ...group, visibles: documentos })
    }
    return result
  }, [state, query, estado])

  const totalDocs = sections.reduce((n, s) => n + s.visibles.length, 0)
  const hasFilters = query !== '' || estado !== 'TODOS'

  // The page resets to 1 whenever the filters change.
  const filterKey = `${query}|${estado}`
  const totalPages = Math.max(1, Math.ceil(sections.length / PAGE_SIZE))
  const page = Math.min(pageState.key === filterKey ? pageState.page : 1, totalPages)
  const pageSections = sections.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function clearFilters() {
    setQuery('')
    setEstado('TODOS')
  }

  return (
    <section aria-labelledby="documentos-titulo">
      <h1 id="documentos-titulo" className="text-4xl font-semibold text-primary">
        Documentos
      </h1>
      <p className="mt-1 text-muted-foreground">
        Cada expediente tiene su propia página de documentos. Seleccione uno para revisarlos en una tabla.
      </p>

      <form
        role="search"
        aria-label="Filtrar documentos"
        onSubmit={(e) => e.preventDefault()}
        className="mt-6 grid gap-4 md:grid-cols-[1fr_14rem]"
      >
        <div>
          <label htmlFor={searchId} className="mb-1 block font-semibold">
            Buscar por radicado, cliente, ciudad o documento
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
        <FilterDropdown
          label="Estado del expediente"
          value={estado}
          onChange={setEstado}
          options={[
            { value: 'TODOS', label: 'Todos' },
            ...ESTADOS.map((s) => ({ value: s, label: ESTADO_LABELS[s] })),
          ]}
        />
      </form>

      <div className="mt-6">
        {state.status === 'loading' && (
          <div role="status" aria-live="polite" className="flex flex-col gap-3">
            <span className="sr-only">Cargando documentos</span>
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-20 motion-reduce:animate-none" />
            ))}
          </div>
        )}

        {state.status === 'error' && (
          <div role="alert" className="rounded-card border border-destructive/50 bg-card p-6 text-destructive">
            <p className="font-semibold">No se pudieron cargar los documentos.</p>
            <Button type="button" onClick={retry} variant="outline" className="mt-3">
              Reintentar
            </Button>
          </div>
        )}

        {state.status === 'ready' && (
          <>
            <p role="status" aria-live="polite" className="mb-3 text-sm text-muted-foreground">
              {sections.length === 1 ? '1 expediente' : `${sections.length} expedientes`},{' '}
              {totalDocs === 1 ? '1 documento' : `${totalDocs} documentos`}
            </p>
            {sections.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-card p-10 text-center">
                <InboxIcon width={40} height={40} className="text-muted-foreground" />
                <h2 className="text-2xl font-semibold">No hay documentos para mostrar</h2>
                <p className="max-w-prose text-muted-foreground">
                  {hasFilters
                    ? 'Ningún expediente ni documento coincide con la búsqueda o el filtro actual.'
                    : can('expedientes.crear')
                      ? 'Aún no se ha registrado ningún expediente.'
                      : 'Aún no tiene expedientes asignados.'}
                </p>
                {hasFilters && (
                  <Button type="button" onClick={clearFilters} >
                    Limpiar filtros
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-card border border-border bg-card">
                <table className="w-full min-w-[52rem] border-collapse text-left">
                  <caption className="sr-only">Expedientes y cantidad de documentos</caption>
                  <thead className="bg-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Radicado</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Cliente</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Ubicación</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Estado</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Documentos</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Última carga</th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        <span className="sr-only">Acciones</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageSections.map((s) => {
                      const last = s.documentos.reduce<string | null>(
                        (max, d) => (max === null || d.createdAt > max ? d.createdAt : max),
                        null,
                      )
                      const count = s.documentos.length
                      return (
                        <tr key={s.expediente.id} className="border-t border-border">
                          <th scope="row" className="px-4 py-2 font-mono text-base font-bold text-primary">
                            {s.expediente.radicado}
                          </th>
                          <td className="px-4 py-2">{s.expediente.cliente}</td>
                          <td className="px-4 py-2">
                            {formatUbicacion(s.expediente)}
                          </td>
                          <td className="px-4 py-2"><EstadoBadge estado={s.expediente.estado} /></td>
                          <td className="px-4 py-2 text-right tabular-nums">
                            {s.visibles.length === count ? count : `${s.visibles.length} de ${count}`}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2">
                            {last ? <time dateTime={last}>{formatDate(last)}</time> : <span className="text-muted-foreground">—</span>}
                          </td>
                          <td className="px-4 py-2 text-right">
                            <Button
                              type="button"
                              onClick={() => onOpenDocumentos(s.expediente.id)}
                              aria-label={`Ver documentos del expediente ${s.expediente.radicado}`}
                            >
                              <FileIcon width={18} height={18} />
                              Ver documentos
                            </Button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <ListPagination
              page={page}
              totalPages={totalPages}
              onPageChange={(next) => setPageState({ key: filterKey, page: next })}
            />
          </>
        )}
      </div>
    </section>
  )
}
