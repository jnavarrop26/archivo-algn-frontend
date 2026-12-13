import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { closeDialogOf } from '../../shared/ui/dialog.ts'
import { ModalDialog } from '../../shared/ui/ModalDialog.tsx'
import { authRepository } from '../auth/repository.ts'

/** Sends the signed-in user a password-reset link; the change itself happens on the emailed page. */
export function CambiarContrasenaDialog({ email, onClose }: { email: string; onClose: () => void }) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')

  async function send() {
    setStatus('sending')
    try {
      await authRepository.requestPasswordReset(email)
      setStatus('sent')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <ModalDialog labelledBy={titleId} onClose={onClose} busy={status === 'sending'}>
      <div ref={ref}>
        <h2 id={titleId} className="text-2xl font-semibold text-primary">
          Cambiar contraseña
        </h2>
        {status === 'sent' ? (
          <p role="status" className="mt-3 font-semibold text-success">
            Enviamos un enlace a {email}. Ábralo para crear la contraseña nueva; vence en poco tiempo.
          </p>
        ) : (
          <p className="mt-3">
            Le enviaremos un enlace a <strong>{email}</strong> para que cree una contraseña nueva.
          </p>
        )}
        {status === 'failed' && (
          <p role="alert" className="mt-3 font-semibold text-destructive">
            No se pudo enviar el correo. Intente de nuevo en unos minutos.
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button type="button" variant="outline" disabled={status === 'sending'} onClick={(e) => closeDialogOf(e.currentTarget)}>
            {status === 'sent' ? 'Cerrar' : 'Cancelar'}
          </Button>
          {status !== 'sent' && (
            <Button type="button" disabled={status === 'sending'} onClick={() => void send()}>
              {status === 'sending' && <Spinner data-icon="inline-start" />}
              {status === 'sending' ? 'Enviando…' : 'Enviar enlace'}
            </Button>
          )}
        </div>
      </div>
    </ModalDialog>
  )
}
