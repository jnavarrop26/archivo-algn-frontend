import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { closeDialogOf } from '../../shared/ui/dialog.ts'
import { ModalDialog } from '../../shared/ui/ModalDialog.tsx'
import { documentoRepository, type DocumentoItem } from './repository.ts'

/** Confirmation before deleting a document. The backend hides it; the stored file is kept. */
export function EliminarDocumentoDialog({
  documento,
  onClose,
  onDeleted,
}: {
  documento: DocumentoItem
  onClose: () => void
  onDeleted: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  async function confirm() {
    setBusy(true)
    setError('')
    try {
      await documentoRepository.remove(documento.id)
      onDeleted()
      closeDialogOf(ref.current)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo eliminar el documento. Intente de nuevo.')
      setBusy(false)
    }
  }

  return (
    <ModalDialog labelledBy="confirmar-eliminar-documento" onClose={onClose} busy={busy}>
      <div ref={ref}>
        <h2 id="confirmar-eliminar-documento" className="text-2xl font-semibold text-primary">
          Eliminar documento
        </h2>
        <p className="mt-3 break-words">¿Desea eliminar «{documento.nombre}»?</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Dejará de aparecer en la lista y no podrá verse ni descargarse. La eliminación queda registrada en la auditoría.
        </p>
        {error && (
          <p role="alert" className="mt-3 font-semibold text-destructive">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            autoFocus
            variant="outline"
            disabled={busy}
            onClick={(e) => closeDialogOf(e.currentTarget)}
          >
            Cancelar
          </Button>
          <button
            type="button"
            onClick={() => void confirm()}
            disabled={busy}
            aria-busy={busy}
            className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center justify-center rounded-control bg-destructive px-4 font-semibold text-white transition-colors duration-150 hover:bg-destructive/90 active:scale-[0.97] disabled:opacity-50"
          >
            {busy ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </div>
    </ModalDialog>
  )
}
