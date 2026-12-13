import { useId, useState } from 'react'
import { Link } from 'react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'
import logo from '../../assets/logo-gonzalez-navarro.svg'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { useAsync } from '../../shared/useAsync.ts'
import { authRepository } from './repository.ts'

export const MIN_PASSWORD_LENGTH = 12

const formSchema = z
  .object({
    password: z.string().min(MIN_PASSWORD_LENGTH, `Use al menos ${MIN_PASSWORD_LENGTH} caracteres.`),
    confirm: z.string().min(1, 'Repita la contraseña.'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden.' })
type FormValues = z.input<typeof formSchema>

const hasSession = () => authRepository.hasSession()

/**
 * Landing page of the emailed recovery link (`/restablecer`). supabase-js turns the link into a
 * temporary session; this page only lets that session set a new password.
 */
export function RestablecerContrasenaView() {
  const uid = useId()
  const { state } = useAsync(hasSession, { pollMs: false })
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onTouched',
    defaultValues: { password: '', confirm: '' },
  })
  const { isSubmitting } = form.formState

  async function submit(data: z.output<typeof formSchema>) {
    setError('')
    try {
      await authRepository.updatePassword(data.password)
      setDone(true)
    } catch {
      setError('No se pudo cambiar la contraseña. El enlace pudo vencer; solicite uno nuevo.')
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-4">
      <div className="page-enter w-full max-w-md rounded-card border border-border bg-card p-6 sm:p-8">
        <img src={logo} alt="González Navarro Abogados Consultores" className="mx-auto h-24 w-auto max-w-full" />
        <h1 className="mt-6 text-center text-3xl font-semibold text-primary">Nueva contraseña</h1>

        {state.status === 'loading' && (
          <div role="status" className="mt-6 flex justify-center">
            <Spinner className="size-8" />
          </div>
        )}

        {done && (
          <div className="mt-6 text-center">
            <p role="status" className="font-semibold text-success">
              Su contraseña se cambió correctamente.
            </p>
            <Button className="mt-4 w-full" render={<Link to="/" />}>
              Ir a iniciar sesión
            </Button>
          </div>
        )}

        {!done && state.status === 'ready' && !state.data && (
          <div className="mt-6 text-center">
            <p role="alert" className="font-semibold text-destructive">
              El enlace no es válido o ya venció.
            </p>
            <Button variant="outline" className="mt-4 w-full" render={<Link to="/" />}>
              Volver a iniciar sesión
            </Button>
          </div>
        )}

        {!done && state.status === 'ready' && state.data && (
          <form onSubmit={(e) => void form.handleSubmit(submit)(e)} noValidate className="mt-6">
            <FieldGroup>
              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={`${uid}-password`}>Nueva contraseña</FieldLabel>
                    <Input
                      {...field}
                      id={`${uid}-password`}
                      type="password"
                      autoComplete="new-password"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="confirm"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={`${uid}-confirm`}>Repita la contraseña</FieldLabel>
                    <Input
                      {...field}
                      id={`${uid}-confirm`}
                      type="password"
                      autoComplete="new-password"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              {error && (
                <p role="alert" className="font-semibold text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="w-full">
                {isSubmitting && <Spinner data-icon="inline-start" />}
                {isSubmitting ? 'Guardando…' : 'Cambiar contraseña'}
              </Button>
            </FieldGroup>
          </form>
        )}
      </div>
    </main>
  )
}
