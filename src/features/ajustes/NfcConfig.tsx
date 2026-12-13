import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { normalize } from '../../shared/text.ts'
import { CopyIcon, NfcIcon } from '../../shared/ui/icons.tsx'
import { ListPagination } from '../../shared/ui/ListPagination.tsx'
import { useAsync } from '../../shared/useAsync.ts'
import { buildNfcUrl, type Expediente } from '../expedientes/model.ts'
import { expedienteRepository } from '../expedientes/repository.ts'
import { canWriteNfc, writeNfcUrl } from './webNfc.ts'

const PAGE_SIZE = 8

const loadExpedientes = () => expedienteRepository.list()

type Status = { kind: 'idle' } | { kind: 'success' | 'error'; message: string }

/** Writes (or copies) the address each expediente's physical NFC chip must hold. */
export function NfcConfig() {
  const searchId = useId()
  const { state, retry } = useAsync(loadExpedientes)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [writingId, setWritingId] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const abort = useRef<AbortController | null>(null)

  // Leaving the page cancels a pending write.
  useEffect(() => () => abort.current?.abort(), [])

  async function write(expediente: Expediente) {
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setWritingId(expediente.id)
    setStatus({ kind: 'idle' })
    try {
      await writeNfcUrl(buildNfcUrl(expediente.id), controller.signal)
      setStatus({ kind: 'success', message: `Chip grabado para el expediente ${expediente.radicado}.` })
    } catch {
      if (!controller.signal.aborted) {
        setStatus({
          kind: 'error',
          message: 'No se pudo grabar el chip. Revise que el NFC esté activado y el permiso concedido.',
        })
      }
    } finally {
      if (abort.current === controller) setWritingId(null)
    }
  }

  function cancel() {
    abort.current?.abort()
    setWritingId(null)
  }

  async function copy(expediente: Expediente) {
    try {
      await navigator.clipboard.writeText(buildNfcUrl(expediente.id))
      setStatus({ kind: 'success', message: `Enlace de ${expediente.radicado} copiado.` })
    } catch {
      setStatus({ kind: 'error', message: 'No se pudo copiar al portapapeles.' })
    }
  }

  const needle = normalize(query.trim())
  const matches =
    state.status === 'ready'
      ? state.data.filter((e) => normalize(`${e.radicado} ${e.cliente}`).includes(needle))
      : []
  const totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const items = matches.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  return (
    <section aria-labelledby="nfc-config-titulo" className="mt-6 max-w-3xl rounded-card border border-border bg-card p-4">
      <h2 id="nfc-config-titulo" className="flex items-center gap-2 text-2xl font-semibold">
        <NfcIcon className="text-muted-foreground" />
        Chips NFC
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {canWriteNfc
          ? 'Elija un expediente, pulse «Grabar chip» y acerque el chip al teléfono.'
          : 'Este dispositivo no puede grabar chips. Abra la aplicación en Chrome para Android o copie el enlace y grábelo con otra aplicación.'}
      </p>
      {window.location.hostname === 'localhost' && !import.meta.env.VITE_APP_URL && (
        <p className="mt-2 text-sm font-semibold text-destructive">
          Los enlaces apuntan a este equipo (localhost). No grabe chips definitivos desde aquí.
        </p>
      )}

      <div className="mt-4 flex flex-col gap-1">
        <label htmlFor={searchId} className="text-sm font-semibold">
          Buscar expediente
        </label>
        <Input
          id={searchId}
          type="search"
          value={query}
          placeholder="Radicado o cliente"
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(1)
          }}
        />
      </div>

      <p
        role="status"
        aria-live="polite"
        className={`mt-2 min-h-5 text-sm font-semibold ${status.kind === 'error' ? 'text-destructive' : 'text-success'}`}
      >
        {status.kind === 'idle' ? '' : status.message}
      </p>

      {state.status === 'loading' && <Skeleton className="h-40 w-full" />}
      {state.status === 'error' && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-destructive">No se pudieron cargar los expedientes.</p>
          <Button type="button" variant="outline" onClick={retry}>
            Reintentar
          </Button>
        </div>
      )}
      {state.status === 'ready' && matches.length === 0 && (
        <p className="text-muted-foreground">No hay expedientes que coincidan.</p>
      )}

      <ul className="divide-y divide-border">
        {items.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-mono text-sm font-bold break-all">{e.radicado}</p>
              <p className="text-sm text-muted-foreground">{e.cliente}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void copy(e)}
                aria-label={`Copiar enlace NFC del expediente ${e.radicado}`}
              >
                <CopyIcon data-icon="inline-start" />
                Copiar enlace
              </Button>
              {canWriteNfc &&
                (writingId === e.id ? (
                  <Button type="button" onClick={cancel}>
                    <Spinner data-icon="inline-start" />
                    Acerque el chip… Cancelar
                  </Button>
                ) : (
                  <Button
                    type="button"
                    disabled={writingId !== null}
                    onClick={() => void write(e)}
                    aria-label={`Grabar chip del expediente ${e.radicado}`}
                  >
                    <NfcIcon data-icon="inline-start" />
                    Grabar chip
                  </Button>
                ))}
            </div>
          </li>
        ))}
      </ul>
      <ListPagination page={current} totalPages={totalPages} onPageChange={setPage} />
    </section>
  )
}
