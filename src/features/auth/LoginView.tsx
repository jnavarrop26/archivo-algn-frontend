import { useId, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'
import logo from '../../assets/logo-gonzalez-navarro.svg'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { isBackendConfigured } from '../../shared/supabase.ts'
import { useCurrentUser } from '../usuarios/CurrentUserContext.tsx'
import { AccessDeniedError, authRepository, InvalidCredentialsError, MOCK_PASSWORD } from './repository.ts'

const formSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Ingrese su correo electrónico.')
    .pipe(z.email('Ingrese un correo electrónico válido.')),
  password: z.string().min(1, 'Ingrese su contraseña.'),
})
type FormValues = z.input<typeof formSchema>

/** "¿Olvidó su contraseña?": asks for the email and sends the recovery link. */
function RecoverForm({ onBack }: { onBack: () => void }) {
  const uid = useId()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'invalid' | 'failed'>('idle')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!z.email().safeParse(email.trim()).success) {
      setStatus('invalid')
      return
    }
    setStatus('sending')
    try {
      await authRepository.requestPasswordReset(email)
      setStatus('sent')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <>
      <h1 className="mt-6 text-center text-3xl font-semibold text-primary">Recuperar contraseña</h1>
      <p className="mt-2 text-center text-muted-foreground">
        Escriba su correo y le enviaremos un enlace para crear una contraseña nueva.
      </p>
      {status === 'sent' ? (
        <p role="status" className="mt-6 font-semibold text-success">
          Si el correo está registrado, recibirá el enlace en unos minutos. Revise también la carpeta de correo no deseado.
        </p>
      ) : (
        <form onSubmit={(e) => void submit(e)} noValidate className="mt-6">
          <FieldGroup>
            <Field data-invalid={status === 'invalid'}>
              <FieldLabel htmlFor={`${uid}-email`}>Correo electrónico</FieldLabel>
              <Input
                id={`${uid}-email`}
                type="email"
                autoComplete="email"
                value={email}
                aria-invalid={status === 'invalid'}
                onChange={(e) => setEmail(e.target.value)}
              />
              {status === 'invalid' && <FieldError errors={[{ message: 'Ingrese un correo electrónico válido.' }]} />}
            </Field>
            {status === 'failed' && (
              <p role="alert" className="font-semibold text-destructive">
                No se pudo enviar el correo. Intente de nuevo en unos minutos.
              </p>
            )}
            <Button type="submit" disabled={status === 'sending'} aria-busy={status === 'sending'} className="w-full">
              {status === 'sending' ? 'Enviando…' : 'Enviar enlace'}
            </Button>
          </FieldGroup>
        </form>
      )}
      <Button type="button" variant="ghost" className="mt-4 w-full" onClick={onBack}>
        Volver a iniciar sesión
      </Button>
    </>
  )
}

export function LoginView() {
  const [recovering, setRecovering] = useState(false)
  const { signIn } = useCurrentUser()
  const uid = useId()
  const [submitError, setSubmitError] = useState('')
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })
  const { isSubmitting } = form.formState

  async function handleValid(data: z.output<typeof formSchema>) {
    setSubmitError('')
    try {
      await signIn(data)
    } catch (error) {
      if (error instanceof InvalidCredentialsError) {
        setSubmitError('Correo o contraseña incorrectos.')
      } else if (error instanceof AccessDeniedError) {
        setSubmitError('Su cuenta no tiene acceso al archivo. Contacte al administrador.')
      } else {
        setSubmitError('No se pudo iniciar sesión. Intente de nuevo.')
      }
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-4">
      <div className="page-enter w-full max-w-md rounded-card border border-border bg-card p-6 sm:p-8">
        <img src={logo} alt="González Navarro Abogados Consultores" className="mx-auto h-24 w-auto max-w-full" />
        {recovering ? (
          <RecoverForm onBack={() => setRecovering(false)} />
        ) : (
        <>
        <h1 className="mt-6 text-center text-3xl font-semibold text-primary">Iniciar sesión</h1>
        <p className="mt-2 text-center text-muted-foreground">
          Ingrese con su cuenta para acceder al archivo.
        </p>

        <form onSubmit={(e) => void form.handleSubmit(handleValid)(e)} noValidate className="mt-6">
          <FieldGroup>
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${uid}-email`}>Correo electrónico</FieldLabel>
                  <Input
                    {...field}
                    id={`${uid}-email`}
                    type="email"
                    required
                    aria-required="true"
                    aria-invalid={fieldState.invalid}
                    autoComplete="username"
                    onChange={(e) => {
                      field.onChange(e)
                      setSubmitError('')
                    }}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${uid}-password`}>Contraseña</FieldLabel>
                  <Input
                    {...field}
                    id={`${uid}-password`}
                    type="password"
                    required
                    aria-required="true"
                    aria-invalid={fieldState.invalid}
                    autoComplete="current-password"
                    onChange={(e) => {
                      field.onChange(e)
                      setSubmitError('')
                    }}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            {submitError && (
              <p role="alert" className="font-semibold text-destructive">
                {submitError}
              </p>
            )}
            <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="w-full">
              {isSubmitting ? 'Ingresando…' : 'Ingresar'}
            </Button>
          </FieldGroup>
        </form>
        <Button type="button" variant="ghost" className="mt-2 w-full" onClick={() => setRecovering(true)}>
          ¿Olvidó su contraseña?
        </Button>
        </>
        )}

        {import.meta.env.DEV && !isBackendConfigured && (
          <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">
            Solo desarrollo: <code>laura.gomez@archivo-algn.example</code> (abogada),{' '}
            <code>pedro.salazar@archivo-algn.example</code> (asistente) o{' '}
            <code>ana.beltran@archivo-algn.example</code> (admin). Contraseña: <code>{MOCK_PASSWORD}</code>.
          </p>
        )}
      </div>
    </main>
  )
}
