import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { formatBytes, formatDate } from '../../shared/format.ts'
import { ListPagination } from '../../shared/ui/ListPagination.tsx'
import { SortHeader, type SortDirection } from '../../shared/ui/SortHeader.tsx'
import { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  ArchiveIcon,
  CheckIcon,
  CopyIcon,
  FileIcon,
  ImageIcon,
  TableIcon,
  TrashIcon,
} from '../../shared/ui/icons.tsx'
import { Badge } from '@/components/ui/badge'
import { CLASIFICACION_LABELS, SIN_CATEGORIA_LABEL, TIPO_DOCUMENTO_LABELS } from '../expedientes/model.ts'
import { UserAvatar } from '../usuarios/UserAvatar.tsx'
import { getFileType, type FileKind } from './fileType.ts'
import { documentoRepository, type DocumentoItem } from './repository.ts'
import { usePermissions } from '../usuarios/permissions.ts'
import { EliminarDocumentoDialog } from './EliminarDocumentoDialog.tsx'
import { VistaDocumento } from './VistaDocumento.tsx'

type SortKey = 'nombre' | 'tipo' | 'categoria' | 'tamano' | 'createdAt'

const PAGE_SIZE = 10

/** Label of the document's process category; documents from before categories existed have none. */
function categoriaLabel(d: DocumentoItem): string {
  return d.categoria ? CLASIFICACION_LABELS[d.categoria] : SIN_CATEGORIA_LABEL
}

const KIND_ICONS: Record<FileKind, ReactNode> = {
  pdf: <FileIcon className="text-destructive" />,
  word: <FileIcon className="text-blue-700 dark:text-blue-400" />,
  excel: <TableIcon className="text-green-700 dark:text-green-400" />,
  image: <ImageIcon className="text-purple-700 dark:text-purple-400" />,
  text: <FileIcon className="text-muted-foreground" />,
  archive: <ArchiveIcon className="text-muted-foreground" />,
  email: <FileIcon className="text-muted-foreground" />,
  other: <FileIcon className="text-muted-foreground" />,
}

/**
 * Review table for the documents of one expediente. Always rendered as a real
 * table (scrolls horizontally on narrow screens) so it can be scanned and sorted.
 */
export function DocumentosTable({
  documentos,
  caption,
  onDeleted,
}: {
  documentos: DocumentoItem[]
  caption: string
  /** Called after a document was deleted so the list can reload. */
  onDeleted: () => void
}) {
  const { can } = usePermissions()
  const canDelete = can('documentos.eliminar')
  const [deleting, setDeleting] = useState<DocumentoItem | null>(null)
  const captionId = useId()
  const [sortKey, setSortKey] = useState<SortKey>('createdAt')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [message, setMessage] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  /** Row whose copy failed: its full hash is shown so it can be selected by hand. */
  const [failedId, setFailedId] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const [pageState, setPageState] = useState({ key: '', page: 1 })
  const [downloadError, setDownloadError] = useState('')
  const [preview, setPreview] = useState<DocumentoItem | null>(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const sorted = useMemo(() => {
    const factor = sortDirection === 'asc' ? 1 : -1
    return [...documentos].sort((a, b) => {
      if (sortKey === 'tamano') return (a.tamano - b.tamano) * factor
      if (sortKey === 'tipo') {
        return TIPO_DOCUMENTO_LABELS[a.tipo].localeCompare(TIPO_DOCUMENTO_LABELS[b.tipo], 'es') * factor
      }
      if (sortKey === 'categoria') {
        return categoriaLabel(a).localeCompare(categoriaLabel(b), 'es') * factor
      }
      return String(a[sortKey]).localeCompare(String(b[sortKey]), 'es') * factor
    })
  }, [documentos, sortKey, sortDirection])

  // The page resets to 1 when the sort or the number of rows changes.
  const pageKey = `${sortKey}|${sortDirection}|${documentos.length}`
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const page = Math.min(pageState.key === pageKey ? pageState.page : 1, totalPages)
  const pageItems = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection(key === 'nombre' || key === 'tipo' || key === 'categoria' ? 'asc' : 'desc')
    }
  }

  function announce(text: string) {
    setMessage(text)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setMessage('')
      setCopiedId(null)
    }, 3000)
  }

  async function download(d: DocumentoItem) {
    setDownloadError('')
    try {
      // The link forces an attachment, so the browser downloads without leaving the page.
      window.location.assign(await documentoRepository.getDownloadUrl(d.id))
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : 'No se pudo descargar el archivo.')
    }
  }

  async function copyHash(d: DocumentoItem) {
    try {
      await navigator.clipboard.writeText(d.sha256)
      setCopiedId(d.id)
      setFailedId(null)
      announce(`Huella SHA-256 de ${d.nombre} copiada.`)
    } catch {
      setCopiedId(null)
      setFailedId(d.id)
      announce('No se pudo copiar la huella. Selecciónela manualmente.')
    }
  }

  const sortProps = { sortKey, sortDirection, onSort: handleSort }

  return (
    <div>
      <p role="status" aria-live="polite" className={`min-h-6 text-sm font-semibold ${failedId ? 'text-destructive' : 'text-success'}`}>
        {message && (
          <span key={message} className="fade-in">
            {message}
          </span>
        )}
      </p>
      {downloadError && (
        <p role="alert" className="mb-2 text-sm font-semibold text-destructive">
          {downloadError}
        </p>
      )}
      <div className="overflow-x-auto border-y border-border bg-card">
        <Table aria-labelledby={captionId} className="min-w-[64rem] text-base">
          <TableCaption id={captionId} className="pb-4">
            {caption}
          </TableCaption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SortHeader label="Documento" column="nombre" {...sortProps} />
              <SortHeader label="Tipo" column="tipo" {...sortProps} />
              <SortHeader label="Categoría" column="categoria" {...sortProps} />
              <SortHeader label="Tamaño" column="tamano" align="right" {...sortProps} />
              <TableHead scope="col">Subido por</TableHead>
              <SortHeader label="Fecha de carga" column="createdAt" {...sortProps} />
              <TableHead scope="col">Huella SHA-256</TableHead>
              {canDelete && <TableHead scope="col"><span className="sr-only">Acciones</span></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageItems.map((d) => {
              const type = getFileType(d.mime)
              // Browsers can display PDFs and images; other files are downloaded.
              const viewable = type.kind === 'pdf' || type.kind === 'image'
              return (
                <TableRow key={d.id}>
                  <TableHead scope="row" className="font-normal whitespace-normal">
                    <span className="flex items-center gap-3">
                      {KIND_ICONS[type.kind]}
                      <button
                        type="button"
                        onClick={() => (viewable ? setPreview(d) : void download(d))}
                        aria-label={`${viewable ? 'Ver' : 'Descargar'} ${d.nombre}`}
                        title={viewable ? 'Ver' : 'Descargar'}
                        className="min-h-11 min-w-0 break-words rounded-control text-left font-semibold underline underline-offset-4 hover:text-primary"
                      >
                        {d.nombre}
                      </button>
                    </span>
                  </TableHead>
                  <TableCell>
                    <Badge variant="secondary">{TIPO_DOCUMENTO_LABELS[d.tipo]}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{categoriaLabel(d)}</Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatBytes(d.tamano)}</TableCell>
                  <TableCell>
                    <UserAvatar nombre={d.subidoPorNombre} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <time dateTime={d.createdAt}>{formatDate(d.createdAt)}</time>
                  </TableCell>
                  <TableCell className="py-1">
                    <span className="inline-flex items-center gap-1">
                      <code
                        title={d.sha256}
                        className={`font-mono text-sm ${failedId === d.id ? 'max-w-48 break-all whitespace-normal select-all' : ''}`}
                      >
                        {failedId === d.id ? d.sha256 : d.sha256.slice(0, 8)}
                      </code>
                      <button
                        type="button"
                        onClick={() => void copyHash(d)}
                        aria-label={`Copiar huella SHA-256 completa de ${d.nombre}`}
                        title={d.sha256}
                        className="inline-flex min-h-9 min-w-9 pointer-coarse:min-h-11 pointer-coarse:min-w-11 items-center justify-center rounded-control transition-[background-color,transform] duration-150 hover:bg-accent active:scale-95"
                      >
                        <span key={copiedId === d.id ? 'ok' : 'copy'} className="icon-swap">
                          {copiedId === d.id ? (
                            <CheckIcon width={18} height={18} />
                          ) : (
                            <CopyIcon width={18} height={18} />
                          )}
                        </span>
                      </button>
                    </span>
                  </TableCell>
                  {canDelete && (
                    <TableCell className="py-1">
                      <button
                        type="button"
                        onClick={() => setDeleting(d)}
                        aria-label={`Eliminar ${d.nombre}`}
                        title="Eliminar"
                        className="inline-flex min-h-9 min-w-9 pointer-coarse:min-h-11 pointer-coarse:min-w-11 items-center justify-center rounded-control text-destructive transition-[background-color,transform] duration-150 hover:bg-destructive/10 active:scale-95"
                      >
                        <TrashIcon width={18} height={18} />
                      </button>
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={3}>
                Total: {documentos.length} {documentos.length === 1 ? 'documento' : 'documentos'}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatBytes(documentos.reduce((sum, d) => sum + d.tamano, 0))}
              </TableCell>
              <TableCell colSpan={canDelete ? 4 : 3} />
            </TableRow>
          </TableFooter>
        </Table>
      </div>
      <ListPagination
        page={page}
        totalPages={totalPages}
        onPageChange={(next) => setPageState({ key: pageKey, page: next })}
      />
      {deleting && (
        <EliminarDocumentoDialog
          documento={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setMessage(`${deleting.nombre} se eliminó.`)
            onDeleted()
          }}
        />
      )}
      {preview && (
        <VistaDocumento
          documento={preview}
          onDownload={() => void download(preview)}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  )
}
