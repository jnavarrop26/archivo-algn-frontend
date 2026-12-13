import { useCallback, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { useAsync } from '../../shared/useAsync.ts'
import { closeDialogOf } from '../../shared/ui/dialog.ts'
import { ModalDialog } from '../../shared/ui/ModalDialog.tsx'
import { usuarioRepository } from '../usuarios/repository.ts'
import { rolLabel } from '../usuarios/model.ts'
import type { Expediente } from './model.ts'
import { expedienteRepository } from './repository.ts'

/** ADMIN-only: choose which lawyers and assistants can see an expediente (least privilege). */
export function AsignarUsuariosDialog({ expediente, onClose }: { expediente: Expediente; onClose: () => void }) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const load = useCallback(async () => {
    const [usuarios, asignados] = await Promise.all([
      usuarioRepository.list(),
      expedienteRepository.listAsignados(expediente.id),
    ])
    // Administrators already see every expediente, so they are not listed.
    return { usuarios: usuarios.filter((u) => u.activo && u.rol !== 'ADMIN'), asignados }
  }, [expediente.id])
  const { state, retry } = useAsync(load, { pollMs: false })
  const [selection, setSelection] = useState<Set<string> | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const selected = selection ?? (state.status === 'ready' ? new Set(state.data.asignados) : new Set<string>())

  function toggle(id: string) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelection(next)
  }

  async function save() {
    setBusy(true)
    setFailed(false)
    try {
      await expedienteRepository.asignar(expediente.id, [...selected])
      closeDialogOf(ref.current)
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <ModalDialog labelledBy={titleId} onClose={onClose} busy={busy}>
      <div ref={ref}>
        <h2 id={titleId} className="text-2xl font-semibold text-primary">
          Asignar usuarios
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Expediente {expediente.radicado}. Solo los usuarios marcados (y los administradores) pueden verlo.
        </p>

        {state.status === 'loading' && (
          <div role="status" aria-live="polite" className="mt-4 flex flex-col gap-2">
            <span className="sr-only">Cargando usuarios</span>
            <Skeleton className="h-11 motion-reduce:animate-none" />
            <Skeleton className="h-11 motion-reduce:animate-none" />
          </div>
        )}
        {state.status === 'error' && (
          <div role="alert" className="mt-4 text-destructive">
            <p className="font-semibold">No se pudieron cargar los usuarios.</p>
            <Button type="button" variant="outline" className="mt-2" onClick={retry}>
              Reintentar
            </Button>
          </div>
        )}
        {state.status === 'ready' && (
          <fieldset className="mt-4 flex max-h-72 flex-col gap-1 overflow-y-auto">
            <legend className="sr-only">Usuarios con acceso al expediente</legend>
            {state.data.usuarios.length === 0 && (
              <p className="text-muted-foreground">No hay abogados ni asistentes activos.</p>
            )}
            {state.data.usuarios.map((u) => (
              <label key={u.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-2 hover:bg-muted">
                <input
                  type="checkbox"
                  className="size-5 accent-primary"
                  checked={selected.has(u.id)}
                  onChange={() => toggle(u.id)}
                />
                <span className="font-semibold">{u.nombre}</span>
                <span className="text-sm text-muted-foreground">{rolLabel(u.rol)}</span>
              </label>
            ))}
          </fieldset>
        )}

        {failed && (
          <p role="alert" className="mt-3 font-semibold text-destructive">
            No se pudieron guardar las asignaciones. Intente de nuevo.
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button type="button" variant="outline" disabled={busy} onClick={(e) => closeDialogOf(e.currentTarget)}>
            Cancelar
          </Button>
          <Button type="button" disabled={busy || state.status !== 'ready'} onClick={() => void save()}>
            {busy && <Spinner data-icon="inline-start" />}
            {busy ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </div>
    </ModalDialog>
  )
}
