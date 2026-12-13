import { useId } from 'react'
import { Button } from '@/components/ui/button'
import { SUPPORT } from '../../shared/support.ts'
import { closeDialogOf } from '../../shared/ui/dialog.ts'
import { ModalDialog } from '../../shared/ui/ModalDialog.tsx'

/** "Ayuda y soporte": who to contact and what to include in the request. */
export function SoporteDialog({ onClose }: { onClose: () => void }) {
  const titleId = useId()
  const hasContact = SUPPORT.email !== '' || SUPPORT.phone !== ''

  return (
    <ModalDialog labelledBy={titleId} onClose={onClose}>
      <h2 id={titleId} className="text-2xl font-semibold text-primary">
        Ayuda y soporte
      </h2>
      {hasContact ? (
        <dl className="mt-4 flex flex-col gap-3">
          {SUPPORT.email && (
            <div>
              <dt className="text-sm font-semibold text-muted-foreground">Correo</dt>
              <dd>
                <a className="font-semibold underline underline-offset-4" href={`mailto:${SUPPORT.email}`}>
                  {SUPPORT.email}
                </a>
              </dd>
            </div>
          )}
          {SUPPORT.phone && (
            <div>
              <dt className="text-sm font-semibold text-muted-foreground">Teléfono</dt>
              <dd>
                <a className="font-semibold underline underline-offset-4" href={`tel:${SUPPORT.phone.replace(/\s+/g, '')}`}>
                  {SUPPORT.phone}
                </a>
              </dd>
            </div>
          )}
          {SUPPORT.hours && (
            <div>
              <dt className="text-sm font-semibold text-muted-foreground">Horario</dt>
              <dd>{SUPPORT.hours}</dd>
            </div>
          )}
        </dl>
      ) : (
        <p className="mt-3">Comuníquese con el administrador del sistema.</p>
      )}
      <p className="mt-4 text-sm text-muted-foreground">
        Para ayudarle más rápido, indique su nombre, el radicado del expediente (si aplica), qué estaba haciendo y el
        mensaje que apareció en pantalla. Nunca envíe su contraseña.
      </p>
      <div className="mt-6 flex justify-end">
        <Button type="button" autoFocus onClick={(e) => closeDialogOf(e.currentTarget)}>
          Cerrar
        </Button>
      </div>
    </ModalDialog>
  )
}
