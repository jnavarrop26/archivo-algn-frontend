import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAsync } from '../../shared/useAsync.ts'
import { CLASIFICACION_LABELS, CLASIFICACIONES } from '../expedientes/model.ts'
import { rolLabel } from '../usuarios/model.ts'
import { UserAvatar } from '../usuarios/UserAvatar.tsx'
import { AsyncSection } from './AsyncSection.tsx'
import { ExpedientesTable } from './MisExpedientes.tsx'
import { loadResumenDespacho } from './queries.ts'
import type { InicioProps } from './InicioView.tsx'

export function AdminInicio({ onNavigate, onOpenTimeline }: InicioProps) {
  const { state, retry } = useAsync(loadResumenDespacho)

  return (
    <div className="flex flex-col gap-10">
      <AsyncSection
        title="Resumen del despacho"
        state={state}
        retry={retry}
        subject="el resumen del despacho"
        isEmpty={(d) => d.expedientes.length === 0 && d.usuarios.length === 0}
        emptyMessage="Aún no hay información para resumir."
        skeletonRows={2}
      >
        {({ expedientes, usuarios, documentos }) => {
          const activos = expedientes.filter((e) => e.estado === 'ACTIVO')
          const porClasificacion = CLASIFICACIONES.map((c) => ({
            clasificacion: c,
            total: activos.filter((e) => e.clasificacion === c).length,
          })).filter((x) => x.total > 0)
          return (
            <div className="grid gap-8 md:grid-cols-2">
              <dl className="grid grid-cols-3 gap-4">
                {[
                  ['Expedientes activos', activos.length],
                  ['Usuarios activos', usuarios.filter((u) => u.activo).length],
                  ['Documentos', documentos],
                ].map(([label, value]) => (
                  // `dt` must come first in the markup; the value is shown above it.
                  <div key={label} className="flex flex-col-reverse justify-end">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-4xl font-semibold text-primary tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <div>
                <h3 className="text-base font-semibold">Activos por clasificación</h3>
                {porClasificacion.length === 0 ? (
                  <p className="mt-2 text-muted-foreground">No hay expedientes activos.</p>
                ) : (
                  <ul className="mt-2 flex flex-col divide-y divide-border">
                    {porClasificacion.map((x) => (
                      <li key={x.clasificacion} className="flex items-center justify-between py-1.5">
                        <span>{CLASIFICACION_LABELS[x.clasificacion]}</span>
                        <span className="font-semibold tabular-nums">{x.total}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )
        }}
      </AsyncSection>

      {state.status !== 'error' && (
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <AsyncSection
          title="Usuarios"
          state={state}
          retry={retry}
          subject="los usuarios"
          isEmpty={(d) => d.usuarios.length === 0}
          emptyMessage="Aún no hay usuarios registrados."
          action={
            <Button type="button" variant="link" onClick={() => onNavigate('usuarios')}>
              Ver usuarios
            </Button>
          }
        >
          {({ usuarios }) => (
            <ul className="flex flex-col divide-y divide-border">
              {usuarios.slice(0, 5).map((u) => (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <UserAvatar nombre={u.nombre} />
                  <span className="flex items-center gap-2">
                    <Badge variant="outline">{rolLabel(u.rol)}</Badge>
                    {!u.activo && <Badge variant="secondary">Inactivo</Badge>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AsyncSection>

        <AsyncSection
          title="Expedientes recientes"
          state={state}
          retry={retry}
          subject="los expedientes recientes"
          isEmpty={(d) => d.expedientes.length === 0}
          emptyMessage="Aún no se ha registrado ningún expediente."
          action={
            <Button type="button" variant="link" onClick={() => onNavigate('expedientes')}>
              Ver todos
            </Button>
          }
        >
          {({ expedientes }) => (
            <ExpedientesTable
              items={[...expedientes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 10)}
              caption="Los diez expedientes actualizados más recientemente."
              onOpenTimeline={onOpenTimeline}
            />
          )}
        </AsyncSection>
      </div>
      )}
    </div>
  )
}
