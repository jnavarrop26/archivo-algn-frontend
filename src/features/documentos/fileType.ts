export type FileKind = 'pdf' | 'word' | 'excel' | 'image' | 'text' | 'archive' | 'email' | 'other'

export interface FileType {
  kind: FileKind
  label: string
}

/** Derive a short, human-friendly type from a MIME type. */
export function getFileType(mime: string): FileType {
  if (mime === 'application/pdf') return { kind: 'pdf', label: 'PDF' }
  if (mime.includes('wordprocessingml') || mime === 'application/msword') {
    return { kind: 'word', label: 'Word' }
  }
  if (mime.includes('spreadsheetml') || mime === 'application/vnd.ms-excel') {
    return { kind: 'excel', label: 'Excel' }
  }
  if (mime.startsWith('image/')) return { kind: 'image', label: 'Imagen' }
  if (mime.startsWith('text/')) return { kind: 'text', label: 'Texto' }
  if (mime === 'application/zip') return { kind: 'archive', label: 'Comprimido' }
  if (mime === 'message/rfc822') return { kind: 'email', label: 'Correo' }
  return { kind: 'other', label: 'Archivo' }
}
