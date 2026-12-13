import { useId, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, type Control, type FieldValues, type Path } from 'react-hook-form'
import * as z from 'zod'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { formatDate } from '../../shared/format.ts'
import { authRepository, InvalidCredentialsError } from '../auth/repository.ts'
import { MIN_PASSWORD_LENGTH } from '../auth/RestablecerContrasenaView.tsx'
import { isBackendConfigured } from '../../shared/supabase.ts'
import { useCurrentUser } from './CurrentUserContext.tsx'
import { initials } from './initials.ts'
import { MOCK_USUARIOS } from './mockData.ts'
import { MOCK_ROLE_USERS } from './mockSession.ts'
import { ROLES } from '../expedientes/model.ts'
import { rolLabel, type UsuarioResponse } from './model.ts'

const perfilSchema = z.object({
  nombres: z.string().trim().min(1, 'Ingrese su nombre.').max(200, 'El nombre no puede superar 200 caracteres.'),
  apellidos: z.string().trim().max(120, 'Los apellidos no pueden superar 120 caracteres.'),
  telefono: z
    .string()
    .trim()
    .max(20, 'El teléfono no puede superar 20 caracteres.')
    .regex(/^[0-9+() -]*$/, 'El teléfono solo admite números y los signos + - ( )'),
  tarjetaProfesional: z.string().trim().max(30, 'La tarjeta profesional no puede superar 30 caracteres.'),
})

const contrasenaSchema = z
  .object({
    actual: z.string().min(1, 'Ingrese su contraseña actual.'),
    nueva: z.string().min(MIN_PASSWORD_LENGTH, `Use al menos ${MIN_PASSWORD_LENGTH} caracteres.`),
    repetida: z.string().min(1, 'Repita la contraseña.'),
  })
  .refine((v) => v.nueva === v.repetida, { path: ['repetida'], message: 'Las contraseñas no coinciden.' })

interface CampoProps<T extends FieldValues> {
  control: Control<T>
  name: Path<T>
  label: string
  type?: string
  autoComplete: string
  required?: boolean
  onEdit: () => void
}

function Campo<T extends FieldValues>({ control, name, label, type = 'text', autoComplete, required, onEdit }: CampoProps<T>) {
  const id = useId()
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>
            {label} {required && <span aria-hidden="true">*</span>}
          </FieldLabel>
          <Input
            {...field}
            id={id}
            type={type}
            autoComplete={autoComplete}
            required={required}
            aria-required={required}
            aria-invalid={fieldState.invalid}
            onChange={(e) => {
              field.onChange(e)
              onEdit()
            }}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  )
}

/** Submit button with the result of the last attempt beside it. */
function Envio({ busy, label, result }: { busy: boolean; label: string; result: { ok: boolean; text: string } | null }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit" disabled={busy} aria-busy={busy}>
        {busy ? 'Guardando…' : label}
      </Button>
      <p
        role="status"
        aria-live="polite"
        className={`fade-in min-h-6 font-semibold ${result?.ok === false ? 'text-destructive' : 'text-success'}`}
      >
        {result?.text}
      </p>
    </div>
  )
}

function DatosPersonalesForm({ user }: { user: UsuarioResponse }) {
  const { updateProfile } = useCurrentUser()
  const form = useForm<z.input<typeof perfilSchema>>({
    resolver: zodResolver(perfilSchema),
    mode: 'onTouched',
    defaultValues: {
      nombres: user.nombres ?? user.nombre,
      apellidos: user.apellidos ?? '',
      telefono: user.telefono ?? '',
      tarjetaProfesional: user.tarjetaProfesional ?? '',
    },
  })
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const clear = () => setResult(null)

  async function handleValid(data: z.output<typeof perfilSchema>) {
    clear()
    try {
      await updateProfile(data)
      form.reset(data)
      setResult({ ok: true, text: 'Perfil actualizado.' })
    } catch {
      setResult({ ok: false, text: 'No se pudo guardar el perfil. Intente de nuevo.' })
    }
  }

  return (
    <form onSubmit={(e) => void form.handleSubmit(handleValid)(e)} noValidate className="mt-4 max-w-md">
      <FieldGroup>
        <Campo control={form.control} name="nombres" label="Nombres" autoComplete="given-name" required onEdit={clear} />
        <Campo control={form.control} name="apellidos" label="Apellidos" autoComplete="family-name" onEdit={clear} />
        <Campo control={form.control} name="telefono" label="Teléfono" type="tel" autoComplete="tel" onEdit={clear} />
        <Campo control={form.control} name="tarjetaProfesional" label="Tarjeta profesional" autoComplete="off" onEdit={clear} />
        <Envio busy={form.formState.isSubmitting} label="Guardar cambios" result={result} />
      </FieldGroup>
    </form>
  )
}

function ContrasenaForm({ email }: { email: string }) {
  const form = useForm<z.input<typeof contrasenaSchema>>({
    resolver: zodResolver(contrasenaSchema),
    mode: 'onTouched',
    defaultValues: { actual: '', nueva: '', repetida: '' },
  })
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const clear = () => setResult(null)

  async function handleValid(data: z.output<typeof contrasenaSchema>) {
    clear()
    try {
      await authRepository.changePassword(email, data.actual, data.nueva)
      form.reset()
      setResult({ ok: true, text: 'Contraseña actualizada.' })
    } catch (error) {
      setResult({
        ok: false,
        text:
          error instanceof InvalidCredentialsError
            ? 'La contraseña actual no es correcta.'
            : 'No se pudo cambiar la contraseña. Use una distinta y más segura.',
      })
    }
  }

  return (
    <form onSubmit={(e) => void form.handleSubmit(handleValid)(e)} noValidate className="mt-4 max-w-md">
      <FieldGroup>
        <Campo control={form.control} name="actual" label="Contraseña actual" type="password" autoComplete="current-password" required onEdit={clear} />
        <Campo control={form.control} name="nueva" label="Contraseña nueva" type="password" autoComplete="new-password" required onEdit={clear} />
        <Campo control={form.control} name="repetida" label="Repita la contraseña nueva" type="password" autoComplete="new-password" required onEdit={clear} />
        <Envio busy={form.formState.isSubmitting} label="Cambiar contraseña" result={result} />
      </FieldGroup>
    </form>
  )
}

/** Development-only: switch the mock signed-in user among one user per role. */
function RolDePrueba({ user }: { user: UsuarioResponse }) {
  const { switchMockUser } = useCurrentUser()
  const uid = useId()
  const [failed, setFailed] = useState(false)
  const roleItems = ROLES.map((rol) => {
    const id = MOCK_ROLE_USERS[rol]
    const nombre = MOCK_USUARIOS.find((u) => u.id === id)?.nombre ?? ''
    return { value: id, label: `${rolLabel(rol)} · ${nombre}` }
  })

  return (
    <div className="mt-8 max-w-md border-t border-border pt-6">
      <Label htmlFor={`${uid}-rol`}>Rol de prueba (solo desarrollo)</Label>
      <Select
        items={roleItems}
        value={user.id}
        onValueChange={(id) => {
          if (!id) return
          setFailed(false)
          switchMockUser(id).catch(() => setFailed(true))
        }}
      >
        <SelectTrigger id={`${uid}-rol`} className="mt-2 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {roleItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <p className="mt-2 text-sm text-muted-foreground">
        Cambiar el rol reinicia la sesión simulada y vuelve a Inicio.
      </p>
      {failed && (
        <p role="alert" className="mt-2 font-semibold text-destructive">
          No se pudo cambiar el rol de prueba.
        </p>
      )}
    </div>
  )
}

export function PerfilView() {
  const { state, retry, signOut } = useCurrentUser()
  const [signingOut, setSigningOut] = useState(false)

  return (
    <section aria-labelledby="perfil-titulo">
      <h1 id="perfil-titulo" className="text-4xl font-semibold text-primary">
        Perfil
      </h1>

      {state.status === 'loading' && (
        <div role="status" aria-live="polite" className="mt-6 flex flex-col gap-3">
          <span className="sr-only">Cargando perfil</span>
          <Skeleton className="h-24 motion-reduce:animate-none" />
          <Skeleton className="h-40 motion-reduce:animate-none" />
        </div>
      )}

      {state.status === 'error' && (
        <div role="alert" className="mt-6 rounded-card border border-destructive/50 bg-card p-6 text-destructive">
          <p className="font-semibold">No se pudo cargar el perfil.</p>
          <Button type="button" onClick={retry} variant="outline" className="mt-3">
            Reintentar
          </Button>
        </div>
      )}

      {state.status === 'ready' && (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-5 rounded-card border border-border bg-card p-5">
            <Avatar className="size-20">
              <AvatarFallback aria-hidden="true" className="text-2xl font-semibold">
                {initials(state.user.nombre)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold break-words">{state.user.nombre}</h2>
              <p className="break-all text-muted-foreground">{state.user.email}</p>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <Badge variant="outline">{rolLabel(state.user.rol)}</Badge>
                <span>
                  Miembro desde <time dateTime={state.user.createdAt}>{formatDate(state.user.createdAt)}</time>
                </span>
              </p>
            </div>
          </div>

          <h2 className="mt-8 text-2xl font-semibold">Datos de la cuenta</h2>
          <dl className="mt-4 grid max-w-md grid-cols-[auto_1fr] gap-x-8 gap-y-2">
            <dt className="text-muted-foreground">Correo electrónico</dt>
            <dd className="break-all">{state.user.email}</dd>
            <dt className="text-muted-foreground">Rol</dt>
            <dd>{rolLabel(state.user.rol)}</dd>
            <dt className="text-muted-foreground">Estado de la cuenta</dt>
            <dd>{state.user.activo ? 'Activa' : 'Inactiva'}</dd>
          </dl>
          <p className="mt-2 text-sm text-muted-foreground">El correo y el rol los cambia un administrador.</p>

          <h2 className="mt-8 text-2xl font-semibold">Datos personales</h2>
          {/* Keyed so the forms reset if the user record is replaced. */}
          <DatosPersonalesForm key={state.user.id} user={state.user} />

          <h2 className="mt-8 text-2xl font-semibold">Cambiar contraseña</h2>
          <ContrasenaForm key={`contrasena-${state.user.id}`} email={state.user.email} />
          {import.meta.env.DEV && !isBackendConfigured && <RolDePrueba user={state.user} />}

          <div className="mt-8 max-w-md border-t border-border pt-6">
            <Button
              type="button"
              variant="outline"
              disabled={signingOut}
              aria-busy={signingOut}
              onClick={() => {
                setSigningOut(true)
                signOut().catch(() => setSigningOut(false))
              }}
            >
              {signingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
