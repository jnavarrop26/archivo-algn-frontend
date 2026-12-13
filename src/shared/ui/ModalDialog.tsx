import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  labelledBy: string
  onClose: () => void
  children: ReactNode
  className?: string
  /** While true (a save or delete is in flight), Escape does not close the dialog. */
  busy?: boolean
}

/**
 * Native modal <dialog>. Opens on mount; the browser traps focus, closes on
 * Escape and restores focus to the previously focused element on close.
 * Mount it conditionally and unmount it from `onClose`.
 */
export function ModalDialog({ labelledBy, onClose, children, className = '', busy = false }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onCancel={(e) => {
        if (busy) e.preventDefault()
      }}
      // Browsers may ignore a repeated `cancel` preventDefault, so also stop the key.
      onKeyDown={(e) => {
        if (busy && e.key === 'Escape') e.preventDefault()
      }}
      className={`m-auto w-[min(92vw,34rem)] rounded-modal bg-card p-6 text-card-foreground ${className}`}
    >
      {children}
    </dialog>
  )
}
