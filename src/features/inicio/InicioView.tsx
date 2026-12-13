import type { ViewId } from '../../app/navigation.ts'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useCurrentUser } from '../usuarios/CurrentUserContext.tsx'
import { rolLabel } from '../usuarios/model.ts'
import { AbogadoInicio } from './AbogadoInicio.tsx'
import { AdminInicio } from './AdminInicio.tsx'
import { AsistenteInicio } from './AsistenteInicio.tsx'

export interface InicioProps {
  onNavigate: (view: ViewId) => void
  onOpenTimeline: (expedienteId: string) => void
  onOpenDocumentos: (expedienteId: string) => void
}

/** Role-based landing page. */
export function InicioView(props: InicioProps) {
  const { state, retry } = useCurrentUser()

  return (
    <section aria-labelledby="inicio-titulo">
      <h1 id="inicio-titulo" className="text-4xl font-semibold text-primary">
        Inicio
      </h1>

      {state.status === 'ready' ? (
        <>
          <p className="mt-1 text-muted-foreground">
            Hola, {state.user.nombre.split(' ')[0]}. Ingresó como {rolLabel(state.user.rol).toLowerCase()}.
          </p>
          <div className="mt-8">
            {state.user.rol === 'ADMIN' && <AdminInicio {...props} />}
            {state.user.rol === 'ABOGADO' && <AbogadoInicio {...props} />}
            {state.user.rol === 'ASISTENTE' && <AsistenteInicio {...props} />}
          </div>
        </>
      ) : state.status === 'error' ? (
        <div role="alert" className="mt-8 rounded-card border border-destructive/50 bg-card p-6 text-destructive">
          <p className="font-semibold">No se pudo cargar su sesión.</p>
          <Button type="button" onClick={retry} variant="outline" className="mt-3">
            Reintentar
          </Button>
        </div>
      ) : (
        <div role="status" aria-live="polite" className="mt-8 flex flex-col gap-3">
          <span className="sr-only">Cargando inicio</span>
          <Skeleton className="h-16 motion-reduce:animate-none" />
          <Skeleton className="h-40 motion-reduce:animate-none" />
        </div>
      )}
    </section>
  )
}
