import { useCallback, useId, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAsync } from '../../shared/useAsync.ts'
import { closeDialogOf } from '../../shared/ui/dialog.ts'
import { ModalDialog } from '../../shared/ui/ModalDialog.tsx'
import { documentoRepository, type DocumentoItem } from './repository.ts'

/** Shows a PDF or an image without leaving the app. */
export function VistaDocumento({
  documento,
  onDownload,
  onClose,
}: {
  documento: DocumentoItem
  onDownload: () => void
  onClose: () => void
}) {
  const titleId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const load = useCallback(() => documentoRepository.getPreviewUrl(documento.id), [documento.id])
  const { state, retry } = useAsync(load)

  return (
    <ModalDialog labelledBy={titleId} onClose={onClose} className="!w-[min(96vw,64rem)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="min-w-0 break-words text-2xl font-semibold text-primary">
          {documento.nombre}
        </h2>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onDownload}>
            Descargar
          </Button>
          <Button ref={closeRef} type="button" onClick={() => closeDialogOf(closeRef.current)}>
            Cerrar
          </Button>
        </div>
      </div>

      <div className="mt-4 h-[70dvh]">
        {state.status === 'loading' ? (
          <div role="status" aria-live="polite" className="h-full">
            <span className="sr-only">Cargando documento</span>
            <Skeleton className="h-full motion-reduce:animate-none" />
          </div>
        ) : state.status === 'error' ? (
          <div role="alert" className="text-destructive">
            <p className="font-semibold">No se pudo mostrar el documento.</p>
            <Button type="button" variant="outline" onClick={retry} className="mt-3">
              Reintentar
            </Button>
          </div>
        ) : documento.mime.startsWith('image/') ? (
          <img src={state.data} alt={documento.nombre} className="mx-auto h-full object-contain" />
        ) : (
          <iframe src={state.data} title={documento.nombre} className="size-full border border-border" />
        )}
      </div>
    </ModalDialog>
  )
}
