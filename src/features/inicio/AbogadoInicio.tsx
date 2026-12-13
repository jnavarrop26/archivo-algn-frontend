import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAsync } from '../../shared/useAsync.ts'
import { PlusIcon } from '../../shared/ui/icons.tsx'
import { ExpedienteFormDialog } from '../expedientes/ExpedienteFormDialog.tsx'
import type { ExpedienteInput } from '../expedientes/model.ts'
import { expedienteRepository } from '../expedientes/repository.ts'
import { usePermissions } from '../usuarios/permissions.ts'
import { MisExpedientes } from './MisExpedientes.tsx'
import { ProximosEventos } from './ProximosEventos.tsx'
import { loadExpedientes, loadProximosEventos } from './queries.ts'
import type { InicioProps } from './InicioView.tsx'

export function AbogadoInicio({ onNavigate, onOpenTimeline }: InicioProps) {
  const expedientes = useAsync(loadExpedientes)
  const eventos = useAsync(loadProximosEventos)
  const { can } = usePermissions()
  const [creating, setCreating] = useState(false)

  async function handleCreate(input: ExpedienteInput) {
    await expedienteRepository.create(input)
    expedientes.retry()
  }

  return (
    <div className="flex flex-col gap-10">
      {can('expedientes.crear') && (
        <div>
          <Button type="button" onClick={() => setCreating(true)}>
            <PlusIcon width={18} height={18} />
            Registrar expediente
          </Button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <MisExpedientes
          state={expedientes.state}
          retry={expedientes.retry}
          onOpenTimeline={onOpenTimeline}
          onVerTodos={() => onNavigate('expedientes')}
        />
        <ProximosEventos state={eventos.state} retry={eventos.retry} onOpenTimeline={onOpenTimeline} />
      </div>
      {creating && <ExpedienteFormDialog onSubmit={handleCreate} onClose={() => setCreating(false)} />}
    </div>
  )
}
