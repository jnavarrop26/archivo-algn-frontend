import { useId, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import {
  CLASIFICACION_LABELS,
  CLASIFICACIONES,
  TIPO_DOCUMENTO_LABELS,
  TIPOS_DOCUMENTO,
  type ClasificacionExpediente,
  type TipoDocumento,
} from '../expedientes/model.ts'
import { ApiError } from '../../shared/api.ts'
import { formatBytes } from '../../shared/format.ts'
import { PlusIcon, UploadIcon } from '../../shared/ui/icons.tsx'
import { documentoRepository } from './repository.ts'

/** Mirrors the backend limits so the user gets the answer before uploading. */
const MAX_BYTES = 50 * 1024 * 1024
const MAX_NOMBRE = 80
const ACCEPTED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
]

const TIPO_ITEMS = TIPOS_DOCUMENTO.map((t) => ({ value: t, label: TIPO_DOCUMENTO_LABELS[t] }))
const CATEGORIA_ITEMS = CLASIFICACIONES.map((c) => ({ value: c, label: CLASIFICACION_LABELS[c] }))

function validate(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return 'Solo se permiten archivos PDF, Word (.docx), JPG o PNG.'
  if (file.size === 0) return 'El archivo está vacío.'
  if (file.size > MAX_BYTES) return 'El archivo supera el máximo de 50 MB.'
  return null
}

type Status =
  | { kind: 'idle' }
  | { kind: 'uploading' }
  | { kind: 'info'; message: string }
  | { kind: 'done'; message: string }
  | { kind: 'error'; message: string }
  | { kind: 'duplicate'; message: string }

/** Upload section of an expediente's documents page: drop zone, right-click menu and metadata form. */
export function SubirDocumento({
  expedienteId,
  onUploaded,
}: {
  expedienteId: string
  onUploaded: () => void
}) {
  const inputId = useId()
  const hintId = useId()
  const tipoId = useId()
  const nombreId = useId()
  const categoriaId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [tipo, setTipo] = useState<TipoDocumento | null>(null)
  const [nombre, setNombre] = useState('')
  const [categoria, setCategoria] = useState<ClasificacionExpediente | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [warningOpen, setWarningOpen] = useState(false)
  const uploading = status.kind === 'uploading'

  function choose(selected: File | null, extra?: string) {
    const error = selected && validate(selected)
    setFile(error ? null : selected)
    if (error) setStatus({ kind: 'error', message: error })
    else if (extra) setStatus({ kind: 'info', message: extra })
    else setStatus({ kind: 'idle' })
  }

  function openPicker() {
    inputRef.current?.click()
  }

  function clearFile() {
    setFile(null)
    setStatus({ kind: 'idle' })
    if (inputRef.current) inputRef.current.value = ''
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    if (uploading) return
    const dropped = Array.from(e.dataTransfer.files)
    const first = dropped[0]
    if (!first) return
    choose(
      first,
      dropped.length > 1 ? `Solo se sube un archivo a la vez: se tomó «${first.name}».` : undefined,
    )
  }

  async function upload(confirmarDuplicado = false) {
    if (uploading) return
    if (!file) {
      setStatus({ kind: 'error', message: 'Seleccione o arrastre un archivo.' })
      return
    }
    if (!tipo) {
      setStatus({ kind: 'error', message: 'Seleccione el tipo de documento.' })
      return
    }
    if (!categoria) {
      setStatus({ kind: 'error', message: 'Seleccione la categoría del proceso.' })
      return
    }
    if (nombre.trim() === '') {
      setStatus({ kind: 'error', message: 'Escriba el nombre del documento.' })
      return
    }
    setStatus({ kind: 'uploading' })
    try {
      await documentoRepository.upload(expedienteId, file, tipo, categoria, nombre, confirmarDuplicado)
      setStatus({ kind: 'done', message: `${file.name} se subió correctamente.` })
      setFile(null)
      setTipo(null)
      setCategoria(null)
      setNombre('')
      if (inputRef.current) inputRef.current.value = ''
      onUploaded()
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setStatus({ kind: 'duplicate', message: error.message })
        setWarningOpen(true)
        return
      }
      const message = error instanceof Error ? error.message : 'No se pudo subir el archivo.'
      setStatus({ kind: 'error', message })
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    void upload()
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-card border border-border bg-card p-4">
      <h2 className="text-2xl font-semibold">Subir documento</h2>
      <p id={hintId} className="mt-1 text-sm text-muted-foreground">
        PDF, Word (.docx), JPG o PNG. Máximo 50 MB. El sistema arma el nombre final con el radicado, la fecha, el
        tipo y el nombre que escriba. La categoría indica a qué proceso del expediente pertenece.
      </p>

      <ContextMenu>
        <ContextMenuTrigger
          onDragOver={(e: DragEvent) => {
            e.preventDefault()
            if (!uploading) setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'mt-3 flex flex-col items-center gap-2 rounded-card border-2 border-dashed p-6 text-center transition-colors',
            dragging ? 'border-primary bg-accent' : 'border-border bg-muted/30',
          )}
        >
          {uploading ? (
            <>
              <Spinner className="size-8" />
              <p className="font-semibold">Subiendo {file?.name}…</p>
            </>
          ) : file ? (
            <>
              <UploadIcon width={32} height={32} aria-hidden="true" />
              <p className="font-semibold break-all">{file.name}</p>
              <p className="text-sm text-muted-foreground">{formatBytes(file.size)}</p>
              <Button type="button" variant="outline" onClick={clearFile}>
                Quitar archivo
              </Button>
            </>
          ) : (
            <>
              <UploadIcon width={32} height={32} aria-hidden="true" />
              <p>
                Arrastre un archivo aquí o{' '}
                <button
                  type="button"
                  onClick={openPicker}
                  aria-describedby={hintId}
                  className="min-h-11 rounded-control font-semibold underline underline-offset-4 hover:text-primary"
                >
                  selecciónelo
                </button>
              </p>
              <p className="text-sm text-muted-foreground">También puede hacer clic derecho para ver más opciones.</p>
            </>
          )}
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuGroup>
            <ContextMenuLabel className="text-sm">Archivo</ContextMenuLabel>
            <ContextMenuItem disabled={uploading} onClick={openPicker}>
              <UploadIcon width={18} height={18} />
              Seleccionar archivo…
            </ContextMenuItem>
            <ContextMenuItem disabled={uploading || !file} onClick={clearFile}>
              Quitar archivo
            </ContextMenuItem>
          </ContextMenuGroup>
          <ContextMenuSeparator />
          <ContextMenuGroup>
            <ContextMenuLabel className="text-sm">Subida</ContextMenuLabel>
            <ContextMenuItem disabled={uploading || !file} onClick={() => void upload()}>
              <PlusIcon width={18} height={18} />
              Subir documento
            </ContextMenuItem>
          </ContextMenuGroup>
        </ContextMenuContent>
      </ContextMenu>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        aria-label="Archivo"
        tabIndex={-1}
        className="sr-only"
        disabled={uploading}
        onChange={(e) => choose(e.target.files?.[0] ?? null)}
      />

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={nombreId} className="text-sm font-semibold">
            Nombre del documento <span aria-hidden="true">*</span>
          </label>
          <Input
            id={nombreId}
            value={nombre}
            required
            aria-required="true"
            maxLength={MAX_NOMBRE}
            placeholder="Ej. Solicitud de pruebas"
            disabled={uploading}
            onChange={(e) => setNombre(e.target.value)}
            className="w-72"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={tipoId} className="text-sm font-semibold">
            Tipo de documento <span aria-hidden="true">*</span>
          </label>
          <Select
            items={TIPO_ITEMS}
            value={tipo}
            onValueChange={(value) => setTipo(value as TipoDocumento | null)}
            disabled={uploading}
            required
          >
            <SelectTrigger id={tipoId} className="w-52">
              <SelectValue placeholder="Seleccione…" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {TIPO_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={categoriaId} className="text-sm font-semibold">
            Categoría del proceso <span aria-hidden="true">*</span>
          </label>
          <Select
            items={CATEGORIA_ITEMS}
            value={categoria}
            onValueChange={(value) => setCategoria(value as ClasificacionExpediente | null)}
            disabled={uploading}
            required
          >
            <SelectTrigger id={categoriaId} className="w-60">
              <SelectValue placeholder="Seleccione…" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {CATEGORIA_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={uploading}>
          {uploading ? <Spinner data-icon="inline-start" /> : <PlusIcon width={18} height={18} />}
          {uploading ? 'Subiendo…' : 'Subir'}
        </Button>
      </div>

      <p
        role="status"
        aria-live="polite"
        className={cn(
          'mt-2 min-h-5 text-sm font-semibold',
          status.kind === 'error' && 'text-destructive',
          status.kind === 'done' && 'text-success',
          status.kind === 'info' && 'text-muted-foreground',
          // The warning is shown in the hover card; this copy is for screen readers.
          status.kind === 'duplicate' && 'sr-only',
        )}
      >
        {status.kind === 'idle' || status.kind === 'uploading' ? '' : status.message}
      </p>

      {status.kind === 'duplicate' && (
        <div className="flex flex-wrap items-center gap-3">
          <HoverCard open={warningOpen} onOpenChange={setWarningOpen}>
            <HoverCardTrigger
              render={<button type="button" />}
              // Touch screens have no hover: a tap opens the card too.
              onClick={() => setWarningOpen(true)}
              className="min-h-11 rounded-control text-sm font-semibold underline underline-offset-4 hover:text-primary"
            >
              Archivo duplicado
            </HoverCardTrigger>
            <HoverCardContent side="top" align="start" className="w-80 break-words">
              {status.message}
            </HoverCardContent>
          </HoverCard>
          <Button type="button" variant="outline" onClick={() => void upload(true)}>
            Subir de todas formas
          </Button>
        </div>
      )}
    </form>
  )
}
