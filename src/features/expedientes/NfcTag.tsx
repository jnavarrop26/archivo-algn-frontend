import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CheckIcon, CopyIcon } from '../../shared/ui/icons.tsx'
import { buildNfcUrl } from './model.ts'

export function NfcTag({ expedienteId }: { expedienteId: string }) {
  const url = buildNfcUrl(expedienteId)
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setFailed(false)
      setMessage('Enlace copiado al portapapeles.')
    } catch {
      setCopied(false)
      setFailed(true)
      setMessage('No se pudo copiar. Seleccione el texto y cópielo manualmente.')
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setCopied(false)
      setMessage('')
    }, 3000)
  }

  return (
    <div className="rounded-card border border-border bg-muted/50 p-4">
      <p className="text-sm text-muted-foreground">
        Esta es la dirección que se graba en la etiqueta NFC física del expediente.
      </p>
      <p className="mt-2 break-all rounded-control bg-card p-3 font-mono text-sm select-all">{url}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={copy} >
          <span key={copied ? 'ok' : 'copy'} className="icon-swap">
            {copied ? <CheckIcon /> : <CopyIcon />}
          </span>
          {copied ? 'Copiado' : 'Copiar enlace'}
        </Button>
        <p role="status" aria-live="polite" className={`text-sm font-semibold ${failed ? 'text-destructive' : 'text-success'}`}>
          {message && (
            <span key={message} className="fade-in">
              {message}
            </span>
          )}
        </p>
      </div>
    </div>
  )
}
