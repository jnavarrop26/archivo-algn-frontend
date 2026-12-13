import { useAsync } from '../../shared/useAsync.ts'
import { DocumentosRecientes } from './DocumentosRecientes.tsx'
import { MisExpedientes } from './MisExpedientes.tsx'
import { ProximosEventos } from './ProximosEventos.tsx'
import { loadDocumentosRecientes, loadExpedientes, loadProximosEventos } from './queries.ts'
import type { InicioProps } from './InicioView.tsx'

export function AsistenteInicio({ onNavigate, onOpenTimeline, onOpenDocumentos }: InicioProps) {
  const expedientes = useAsync(loadExpedientes)
  const documentos = useAsync(loadDocumentosRecientes)
  const eventos = useAsync(loadProximosEventos)

  return (
    <div className="flex flex-col gap-10">
      <MisExpedientes
        state={expedientes.state}
        retry={expedientes.retry}
        onOpenTimeline={onOpenTimeline}
        onVerTodos={() => onNavigate('expedientes')}
      />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <DocumentosRecientes
          state={documentos.state}
          retry={documentos.retry}
          onOpenDocumentos={onOpenDocumentos}
        />
        <ProximosEventos state={eventos.state} retry={eventos.retry} onOpenTimeline={onOpenTimeline} />
      </div>
    </div>
  )
}
