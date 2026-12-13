import { useId, useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDate } from '../../shared/format.ts'
import { FilterDropdown } from '../../shared/ui/FilterDropdown.tsx'
import { InboxIcon, SearchIcon } from '../../shared/ui/icons.tsx'
import { ROLES, type RolUsuario } from '../expedientes/model.ts'
import { ListPagination } from '../../shared/ui/ListPagination.tsx'
import { SortHeader, type SortDirection } from '../../shared/ui/SortHeader.tsx'
import { normalize } from '../../shared/text.ts'
import { useAsync } from '../../shared/useAsync.ts'
import { CrearUsuarioDialog } from './CrearUsuarioDialog.tsx'
import { usePermissions } from './permissions.ts'
import { UserAvatar } from './UserAvatar.tsx'
import { ROL_LABELS, rolLabel } from './model.ts'
import { usuarioRepository } from './repository.ts'

const PAGE_SIZE = 5

const loadUsuarios = () => usuarioRepository.list()

type RolFilter = RolUsuario | 'TODOS'
type SortKey = 'nombre' | 'createdAt'
function EstadoUsuarioBadge({ activo }: { activo: boolean }) {
  return <Badge variant={activo ? 'default' : 'outline'}>{activo ? 'Activo' : 'Inactivo'}</Badge>
}

function UsuariosSkeleton() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">Cargando usuarios</span>
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-14 motion-reduce:animate-none" />
      ))}
    </div>
  )
}

export function UsuariosView() {
  const { state, retry, refresh } = useAsync(loadUsuarios)
  const { can } = usePermissions()
  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')
  const [rol, setRol] = useState<RolFilter>('TODOS')
  const [sortKey, setSortKey] = useState<SortKey>('nombre')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [pageState, setPageState] = useState({ key: '', page: 1 })
  const searchId = useId()

  const visible = useMemo(() => {
    if (state.status !== 'ready') return []
    const q = normalize(query.trim())
    const factor = sortDirection === 'asc' ? 1 : -1
    return state.data
      .filter(
        (u) =>
          (rol === 'TODOS' || u.rol === rol) && (q === '' || normalize(`${u.nombre} ${u.email}`).includes(q)),
      )
      .sort((a, b) =>
        sortKey === 'nombre'
          ? a.nombre.localeCompare(b.nombre, 'es') * factor
          : a.createdAt.localeCompare(b.createdAt) * factor,
      )
  }, [state, query, rol, sortKey, sortDirection])

  const filterKey = `${query}|${rol}|${sortKey}|${sortDirection}`
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const page = Math.min(pageState.key === filterKey ? pageState.page : 1, totalPages)
  const pageItems = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const hasFilters = query !== '' || rol !== 'TODOS'

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection(key === 'nombre' ? 'asc' : 'desc')
    }
  }

  return (
    <section aria-labelledby="usuarios-titulo">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="usuarios-titulo" className="text-4xl font-semibold text-primary">
            Usuarios
          </h1>
          <p className="mt-1 text-muted-foreground">Directorio de personas con acceso al despacho.</p>
        </div>
        {can('usuarios.crear') && (
          <Button type="button" onClick={() => setCreating(true)}>
            Crear usuario
          </Button>
        )}
      </div>
      {creating && <CrearUsuarioDialog onCreated={() => void refresh()} onClose={() => setCreating(false)} />}

      <form
        role="search"
        aria-label="Buscar usuarios"
        onSubmit={(e) => e.preventDefault()}
        className="mt-6 grid gap-4 md:grid-cols-[1fr_14rem]"
      >
        <div>
          <label htmlFor={searchId} className="mb-1 block font-semibold">
            Buscar por nombre o correo
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ej. Laura"
              autoComplete="off"
              className="pl-11"
            />
          </div>
        </div>
        <FilterDropdown
          label="Rol"
          value={rol}
          onChange={setRol}
          options={[{ value: 'TODOS', label: 'Todos' }, ...ROLES.map((r) => ({ value: r, label: ROL_LABELS[r] }))]}
        />
      </form>

      <div className="mt-6">
        {state.status === 'loading' && <UsuariosSkeleton />}

        {state.status === 'error' && (
          <div role="alert" className="rounded-card border border-destructive/50 bg-card p-6 text-destructive">
            <p className="font-semibold">No se pudieron cargar los usuarios.</p>
            <Button type="button" onClick={retry} variant="outline" className="mt-3">
              Reintentar
            </Button>
          </div>
        )}

        {state.status === 'ready' && (
          <>
            <p role="status" aria-live="polite" className="mb-3 text-sm text-muted-foreground">
              {visible.length === 1 ? '1 usuario' : `${visible.length} usuarios`}
            </p>
            {visible.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-card p-10 text-center">
                <InboxIcon width={40} height={40} className="text-muted-foreground" />
                <h2 className="text-2xl font-semibold">No hay usuarios para mostrar</h2>
                <p className="max-w-prose text-muted-foreground">
                  {hasFilters
                    ? 'Ningún usuario coincide con la búsqueda o el filtro actual.'
                    : 'Aún no hay usuarios registrados.'}
                </p>
                {hasFilters && (
                  <Button
                    type="button"
                    onClick={() => {
                      setQuery('')
                      setRol('TODOS')
                    }}
                  >
                    Limpiar filtros
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto border-y border-border bg-card md:block">
                  <Table className="text-base">
                    <TableCaption className="pb-4">Directorio de usuarios.</TableCaption>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <SortHeader label="Nombre" column="nombre" {...{ sortKey, sortDirection, onSort: handleSort }} />
                        <TableHead scope="col">Correo</TableHead>
                        <TableHead scope="col">Rol</TableHead>
                        <TableHead scope="col">Estado</TableHead>
                        <SortHeader
                          label="Fecha de alta"
                          column="createdAt"
                          {...{ sortKey, sortDirection, onSort: handleSort }}
                        />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pageItems.map((u) => (
                        <TableRow key={u.id} className="hover:bg-accent">
                          <TableHead scope="row" className="py-3 font-normal">
                            <UserAvatar nombre={u.nombre} />
                          </TableHead>
                          <TableCell className="py-3">{u.email}</TableCell>
                          <TableCell className="py-3">
                            <Badge variant="outline">{rolLabel(u.rol)}</Badge>
                          </TableCell>
                          <TableCell className="py-3">
                            <EstadoUsuarioBadge activo={u.activo} />
                          </TableCell>
                          <TableCell className="py-3">
                            <time dateTime={u.createdAt}>{formatDate(u.createdAt)}</time>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                    <TableFooter>
                      <TableRow>
                        <TableCell colSpan={5}>
                          Mostrando {pageItems.length} de {visible.length}{' '}
                          {visible.length === 1 ? 'usuario' : 'usuarios'}
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>

                <ul className="flex flex-col gap-3 md:hidden" aria-label="Lista de usuarios">
                  {pageItems.map((u) => (
                    <li key={u.id} className="rounded-card border border-border bg-card p-4">
                      <div className="flex items-start justify-between gap-2">
                        <UserAvatar nombre={u.nombre} />
                        <EstadoUsuarioBadge activo={u.activo} />
                      </div>
                      <p className="mt-2 text-sm break-all text-muted-foreground">{u.email}</p>
                      <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <Badge variant="outline">{rolLabel(u.rol)}</Badge>
                        Alta: <time dateTime={u.createdAt}>{formatDate(u.createdAt)}</time>
                      </p>
                    </li>
                  ))}
                </ul>

                <ListPagination
                  page={page}
                  totalPages={totalPages}
                  onPageChange={(next) => setPageState({ key: filterKey, page: next })}
                />
              </>
            )}
          </>
        )}
      </div>
    </section>
  )
}
