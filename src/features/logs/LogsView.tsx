import { useCallback, useId, useState, type FormEvent } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatBytes, formatDateTime } from '../../shared/format.ts'
import { useAsync } from '../../shared/useAsync.ts'
import { ListPagination } from '../../shared/ui/ListPagination.tsx'
import { usuarioRepository } from '../usuarios/repository.ts'
import { NIVELES, TIPO_LOG_LABELS, TIPOS_LOG, type LogEntrada, type LogFiltro, type TipoLog } from './model.ts'
import { logRepository, PAGE_SIZE } from './repository.ts'

/** Local date as `yyyy-MM-dd`, the value of a date input. */
function today(): string {
  return new Date().toLocaleDateString('en-CA')
}

const accionLegible = (accion: string) => accion.toLowerCase().replaceAll('_', ' ')

/** Administrator screen: transactional and server logs, kept apart. */
export function LogsView() {
  const fechaId = useId()
  const busquedaId = useId()
  const nivelId = useId()
  const [filtro, setFiltro] = useState<LogFiltro>({
    tipo: 'TRANSACCIONAL',
    fecha: today(),
    busqueda: '',
    nivel: '',
    pagina: 0,
  })
  const [busqueda, setBusqueda] = useState('')

  const load = useCallback(async () => {
    const pagina = await logRepository.consultar(filtro)
    const ids = pagina.entradas.flatMap((e) => (e.usuarioId ? [e.usuarioId] : []))
    const nombres = new Map(
      (ids.length ? await usuarioRepository.resumen(ids) : []).map((u) => [u.id, u.nombre]),
    )
    return { ...pagina, nombres }
  }, [filtro])
  // No polling: every query is recorded in the transactional log.
  const { state, retry, refresh } = useAsync(load, { pollMs: false })

  const cambiar = (cambio: Partial<LogFiltro>) => setFiltro((actual) => ({ ...actual, pagina: 0, ...cambio }))

  function buscar(e: FormEvent) {
    e.preventDefault()
    cambiar({ busqueda: busqueda.trim() })
  }

  const servidor = filtro.tipo === 'SERVIDOR'

  return (
    <section aria-labelledby="logs-titulo">
      <h1 id="logs-titulo" className="text-4xl font-semibold text-primary">
        Registros
      </h1>
      <p className="mt-1 text-muted-foreground">Actividad del sistema. Solo visible para administradores.</p>

      <div role="group" aria-label="Tipo de registro" className="mt-6 flex flex-wrap gap-2">
        {TIPOS_LOG.map((tipo) => (
          <Button
            key={tipo}
            type="button"
            variant={filtro.tipo === tipo ? 'default' : 'outline'}
            aria-pressed={filtro.tipo === tipo}
            onClick={() => cambiar({ tipo, nivel: '' })}
          >
            {TIPO_LOG_LABELS[tipo]}
          </Button>
        ))}
      </div>

      <form onSubmit={buscar} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={fechaId} className="text-sm font-semibold">
            Fecha
          </label>
          <Input
            id={fechaId}
            type="date"
            value={filtro.fecha}
            max={today()}
            required
            onChange={(e) => e.target.value && cambiar({ fecha: e.target.value })}
            className="w-44"
          />
        </div>
        {servidor && (
          <div className="flex flex-col gap-1">
            <label htmlFor={nivelId} className="text-sm font-semibold">
              Nivel
            </label>
            <NativeSelect id={nivelId} value={filtro.nivel} onChange={(e) => cambiar({ nivel: e.target.value })}>
              <option value="">Todos</option>
              {NIVELES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </NativeSelect>
          </div>
        )}
        <div className="flex min-w-60 flex-1 flex-col gap-1">
          <label htmlFor={busquedaId} className="text-sm font-semibold">
            Buscar
          </label>
          <Input
            id={busquedaId}
            type="search"
            value={busqueda}
            placeholder={servidor ? 'Texto, ruta o id de solicitud' : 'Acción, usuario, IP o recurso'}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <Button type="submit">Buscar</Button>
        <Button type="button" variant="outline" onClick={() => void refresh()}>
          Actualizar
        </Button>
      </form>

      <div className="mt-4">
        {state.status === 'loading' && <Skeleton className="h-60 w-full" />}
        {state.status === 'error' && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-destructive">No se pudieron cargar los registros.</p>
            <Button type="button" variant="outline" onClick={retry}>
              Reintentar
            </Button>
          </div>
        )}
        {state.status === 'ready' && (
          <>
            <p role="status" className="text-sm text-muted-foreground">
              {state.data.total === 1 ? '1 registro' : `${state.data.total} registros`}
            </p>
            {state.data.entradas.length > 0 && (
              <div className="mt-2 overflow-x-auto border-y border-border bg-card">
                <Table>
                  <TableCaption className="sr-only">Registros {TIPO_LOG_LABELS[filtro.tipo]}</TableCaption>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead scope="col">Fecha</TableHead>
                      <TableHead scope="col">{servidor ? 'Nivel' : 'Acción'}</TableHead>
                      <TableHead scope="col">Usuario</TableHead>
                      <TableHead scope="col">{servidor ? 'Mensaje' : 'Origen'}</TableHead>
                      <TableHead scope="col">Detalle</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {state.data.entradas.map((e, i) => (
                      <Fila
                        key={`${e.fecha}-${e.requestId}-${i}`}
                        entrada={e}
                        servidor={servidor}
                        usuario={e.usuarioId ? (state.data.nombres.get(e.usuarioId) ?? e.usuarioId) : '—'}
                      />
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            <ListPagination
              page={filtro.pagina + 1}
              totalPages={Math.ceil(state.data.total / PAGE_SIZE)}
              onPageChange={(page) => cambiar({ pagina: page - 1 })}
            />
          </>
        )}
      </div>

      <Archivos key={filtro.tipo} tipo={filtro.tipo} />
    </section>
  )
}

function Fila({ entrada: e, servidor, usuario }: { entrada: LogEntrada; servidor: boolean; usuario: string }) {
  const datos: Array<[string, string | null]> = [
    ['Solicitud', e.requestId],
    ['Petición', [e.metodo, e.ruta].filter(Boolean).join(' ') || null],
    ['Recurso', [e.recurso, e.recursoId].filter(Boolean).join(' ') || null],
    ['Rol', e.rol],
    ['Componente', e.origen],
    [servidor ? 'Traza' : 'Datos', e.detalle],
  ]
  return (
    <TableRow>
      <TableCell className="whitespace-nowrap">
        <time dateTime={e.fecha}>{formatDateTime(e.fecha)}</time>
      </TableCell>
      <TableCell>
        {servidor ? (
          <Badge variant={e.nivel === 'ERROR' ? 'destructive' : 'outline'}>{e.nivel}</Badge>
        ) : (
          <span className="font-semibold first-letter:uppercase">{e.accion && accionLegible(e.accion)}</span>
        )}
      </TableCell>
      <TableCell>{usuario}</TableCell>
      <TableCell className="max-w-md break-words whitespace-normal">
        {servidor ? e.mensaje : [e.cliente, e.ip].filter(Boolean).join(' · ') || '—'}
      </TableCell>
      <TableCell className="max-w-sm whitespace-normal">
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Ver</summary>
          <dl className="pb-2 text-sm">
            {datos.map(
              ([nombre, valor]) =>
                valor && (
                  <div key={nombre} className="mt-1">
                    <dt className="text-muted-foreground">{nombre}</dt>
                    <dd className="max-h-60 overflow-auto font-mono break-all whitespace-pre-wrap">{valor}</dd>
                  </div>
                ),
            )}
          </dl>
        </details>
      </TableCell>
    </TableRow>
  )
}

/** Files stored in the bucket, for dates no longer on the server. */
function Archivos({ tipo }: { tipo: TipoLog }) {
  const load = useCallback(() => logRepository.archivos(tipo), [tipo])
  const { state, retry } = useAsync(load, { pollMs: false })
  const [error, setError] = useState('')

  async function descargar(clave: string) {
    setError('')
    try {
      window.location.assign(await logRepository.enlace(tipo, clave))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo descargar el archivo.')
    }
  }

  return (
    <section aria-labelledby="archivos-titulo" className="mt-10 max-w-3xl">
      <h2 id="archivos-titulo" className="text-2xl font-semibold">
        Archivos guardados
      </h2>
      <p role="alert" className="min-h-5 text-sm font-semibold text-destructive">
        {error}
      </p>
      {state.status === 'loading' && <Skeleton className="h-20 w-full" />}
      {state.status === 'error' && (
        <Button type="button" variant="outline" onClick={retry}>
          Reintentar
        </Button>
      )}
      {state.status === 'ready' && state.data.length === 0 && (
        <p className="text-muted-foreground">Aún no hay archivos en el almacenamiento.</p>
      )}
      {state.status === 'ready' && (
        <ul className="max-h-96 divide-y divide-border overflow-auto">
          {state.data.map((a) => (
            <li key={a.clave} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="font-mono text-sm break-all">{a.clave.slice(a.clave.indexOf('/', 5) + 1)}</p>
                <p className="text-sm text-muted-foreground">
                  {formatBytes(a.tamano)} · {formatDateTime(a.modificado)}
                </p>
              </div>
              <Button type="button" variant="outline" onClick={() => void descargar(a.clave)}>
                Descargar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
