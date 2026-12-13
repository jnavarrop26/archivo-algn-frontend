import type { ReactNode } from 'react'
import { ArchiveIcon, CheckCircleIcon, LockIcon } from '../../shared/ui/icons.tsx'
import { ESTADO_LABELS, type EstadoExpediente } from './model.ts'

const CONFIG: Record<EstadoExpediente, { icon: ReactNode; className: string }> = {
  ACTIVO: {
    icon: <CheckCircleIcon width={16} height={16} />,
    className: 'border border-transparent bg-primary text-primary-foreground',
  },
  CERRADO: {
    icon: <LockIcon width={16} height={16} />,
    className: 'border border-transparent bg-secondary text-secondary-foreground',
  },
  ARCHIVADO: {
    icon: <ArchiveIcon width={16} height={16} />,
    className: 'border border-border bg-background text-foreground',
  },
}

export function EstadoBadge({ estado }: { estado: EstadoExpediente }) {
  const { icon, className } = CONFIG[estado]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${className}`}
    >
      {icon}
      {ESTADO_LABELS[estado]}
    </span>
  )
}
