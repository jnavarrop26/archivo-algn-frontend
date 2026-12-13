import { usePermissions } from '../usuarios/permissions.ts'
import { useId, useMemo, useState } from 'react'
import { useAsync } from '../../shared/useAsync.ts'
import { eventoRepository } from '../eventos/repository.ts'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { FilterDropdown } from '../../shared/ui/FilterDropdown.tsx'
import { InboxIcon, PlusIcon, SearchIcon } from '../../shared/ui/icons.tsx'
import { AsignarUsuariosDialog } from './AsignarUsuariosDialog.tsx'
import { ExpedienteFormDialog } from './ExpedienteFormDialog.tsx'
import { ListPagination } from '../../shared/ui/ListPagination.tsx'
import { normalize } from '../../shared/text.ts'
import type { SortDirection } from '../../shared/ui/SortHeader.tsx'
import { ExpedientesList, type SortKey } from './ExpedientesList.tsx'
import {
  CLASIFICACION_LABELS,
  CLASIFICACIONES,
  ESTADO_LABELS,
  ESTADOS,
  type ClasificacionExpediente,
  type EstadoExpediente,
  type Expediente,
  type ExpedienteInput,
} from './model.ts'
import { expedienteRepository } from './repository.ts'
import { useExpedientes } from './useExpedientes.ts'

const PAGE_SIZE = 5

const loadProximos = () => eventoRepository.listProximos()

type EstadoFilter = EstadoExpediente | 'TODOS'
type ClasificacionFilter = ClasificacionExpediente | 'TODAS'

function ExpedientesSkeleton() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">Cargando expedientes</span>
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-14 motion-reduce:animate-none" />
      ))}
    </div>
  )
}

export function ExpedientesView({
  onOpenDocumentos,
  onOpenTimeline,
}: {
  onOpenDocumentos: (id: string) => void
  onOpenTimeline: (id: string) => void
}) {
  const { state, retry, addItem } = useExpedientes()
  const { can } = usePermissions()
  const canCreate = can('expedientes.crear')
  const [creating, setCreating] = useState(false)
  const [assigning, setAssigning] = useState<Expediente | null>(null)
  const [query, setQuery] = useState('')
  const [estado, setEstado] = useState<EstadoFilter>('TODOS')
  const [clasificacion, setClasificacion] = useState<ClasificacionFilter>('TODAS')
  const [sortKey, setSortKey] = useState<SortKey>('updatedAt')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const { state: proximos } = useAsync(loadProximos)
  const [pageState, setPageState] = useState({ key: '', page: 1 })
  const searchId = useId()

  const visible = useMemo(() => {
    if (state.status !== 'ready') return []
    const q = normalize(query.trim())
    const filtered = state.data.filter(
      (e) =>
        (estado === 'TODOS' || e.estado === estado) &&
        (clasificacion === 'TODAS' || e.clasificacion === clasificacion) &&
        (q === '' || normalize(`${e.radicado} ${e.cliente} ${e.ciudad} ${e.departamento}`).includes(q)),
    )
    const factor = sortDirection === 'asc' ? 1 : -1
    return filtered.sort((a, b) => {
      const left = sortKey === 'radicado' ? a.radicado : a.updatedAt
      const right = sortKey === 'radicado' ? b.radicado : b.updatedAt
      return left.localeCompare(right) * factor
    })
  }, [state, query, estado, clasificacion, sortKey, sortDirection])

  // The page resets to 1 whenever the filters or the sort change.
  const filterKey = `${query}|${estado}|${clasificacion}|${sortKey}|${sortDirection}`
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const page = Math.min(pageState.key === filterKey ? pageState.page : 1, totalPages)
  const pageItems = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection(key === 'updatedAt' ? 'desc' : 'asc')
    }
  }

  async function handleCreate(input: ExpedienteInput) {
    const created = await expedienteRepository.create(input)
    addItem(created)
    setQuery('')
    setEstado('TODOS')
    setClasificacion('TODAS')
    setSortKey('updatedAt')
    setSortDirection('desc')
  }

  function clearFilters() {
    setQuery('')
    setEstado('TODOS')
    setClasificacion('TODAS')
  }

  const hasFilters = query !== '' || estado !== 'TODOS' || clasificacion !== 'TODAS'

  return (
    <section aria-labelledby="expedientes-titulo">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id="expedientes-titulo" className="text-4xl font-semibold text-primary">
            Expedientes
          </h1>
          <p className="mt-1 text-muted-foreground">
            Consulte y gestione los expedientes del despacho.
          </p>
        </div>
        {canCreate && (
          <Button type="button" onClick={() => setCreating(true)}>
            <PlusIcon width={18} height={18} />
            Registrar expediente
          </Button>
        )}
      </div>

      <form
        role="search"
        aria-label="Buscar expedientes"
        onSubmit={(e) => e.preventDefault()}
        className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_14rem_14rem]"
      >
        <div className="md:col-span-2 xl:col-span-1">
          <label htmlFor={searchId} className="mb-1 block font-semibold">
            Buscar por radicado, cliente o ciudad
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ej. 2025-00124"
              autoComplete="off"
              className="pl-11"
            />
          </div>
        </div>
        <FilterDropdown
          label="Estado"
          value={estado}
          onChange={setEstado}
          options={[
            { value: 'TODOS', label: 'Todos' },
            ...ESTADOS.map((s) => ({ value: s, label: ESTADO_LABELS[s] })),
          ]}
        />
        <FilterDropdown
          label="Clasificación"
          value={clasificacion}
          onChange={setClasificacion}
          options={[
            { value: 'TODAS', label: 'Todas' },
            ...CLASIFICACIONES.map((c) => ({ value: c, label: CLASIFICACION_LABELS[c] })),
          ]}
        />
      </form>

      <div className="mt-6">
        {state.status === 'loading' && <ExpedientesSkeleton />}

        {state.status === 'error' && (
          <div role="alert" className="rounded-card border border-destructive/50 bg-card p-6 text-destructive">
            <p className="font-semibold">No se pudieron cargar los expedientes.</p>
            <Button type="button" onClick={retry} variant="outline" className="mt-3">
              Reintentar
            </Button>
          </div>
        )}

        {state.status === 'ready' && (
          <>
            <p role="status" aria-live="polite" className="mb-3 text-sm text-muted-foreground">
              {visible.length === 1 ? '1 expediente' : `${visible.length} expedientes`}
            </p>
            {visible.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-card p-10 text-center">
                <InboxIcon width={40} height={40} className="text-muted-foreground" />
                <h2 className="text-2xl font-semibold">No hay expedientes para mostrar</h2>
                <p className="max-w-prose text-muted-foreground">
                  {hasFilters
                    ? 'Ningún expediente coincide con la búsqueda o el filtro actual.'
                    : canCreate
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
              <ExpedientesList
                items={pageItems}
                total={visible.length}
                sortKey={sortKey}
                sortDirection={sortDirection}
                onSort={handleSort}
                onOpenDocumentos={(e) => onOpenDocumentos(e.id)}
                onOpenTimeline={(e) => onOpenTimeline(e.id)}
                onAssign={can('expedientes.asignar') ? setAssigning : undefined}
                proximos={proximos}
              />
            )}
            {visible.length > 0 && (
              <ListPagination
                page={page}
                totalPages={totalPages}
                onPageChange={(next) => setPageState({ key: filterKey, page: next })}
              />
            )}
          </>
        )}
      </div>

      {canCreate && creating && <ExpedienteFormDialog onSubmit={handleCreate} onClose={() => setCreating(false)} />}
      {assigning && <AsignarUsuariosDialog expediente={assigning} onClose={() => setAssigning(null)} />}
    </section>
  )
}
