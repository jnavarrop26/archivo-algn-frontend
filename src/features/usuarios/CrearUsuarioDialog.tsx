import { useId, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { ApiError } from '../../shared/api.ts'
import { closeDialogOf } from '../../shared/ui/dialog.ts'
import { ModalDialog } from '../../shared/ui/ModalDialog.tsx'
import { MIN_PASSWORD_LENGTH } from '../auth/RestablecerContrasenaView.tsx'
import { ROLES } from '../expedientes/model.ts'
import { ROL_LABELS } from './model.ts'
import { usuarioRepository } from './repository.ts'

const formSchema = z.object({
  nombres: z.string().trim().min(1, 'Ingrese los nombres.').max(120, 'Máximo 120 caracteres.'),
  apellidos: z.string().trim().min(1, 'Ingrese los apellidos.').max(120, 'Máximo 120 caracteres.'),
  email: z.string().trim().pipe(z.email('Ingrese un correo válido.')),
  rol: z.enum(ROLES, 'Seleccione el rol.'),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Use al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
    .max(72, 'Máximo 72 caracteres.'),
})

type FormValues = z.input<typeof formSchema>

const FIELDS = [
  { name: 'nombres', label: 'Nombres', type: 'text' },
  { name: 'apellidos', label: 'Apellidos', type: 'text' },
  { name: 'email', label: 'Correo electrónico', type: 'email' },
  { name: 'password', label: 'Contraseña inicial', type: 'password' },
] as const

export function CrearUsuarioDialog({ onCreated, onClose }: { onCreated: () => void; onClose: () => void }) {
  const uid = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [submitError, setSubmitError] = useState('')
  const form = useForm<FormValues, unknown, z.output<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: 'onTouched',
    defaultValues: { nombres: '', apellidos: '', email: '', rol: 'ASISTENTE', password: '' },
  })
  const { isSubmitting } = form.formState

  async function handleValid(data: z.output<typeof formSchema>) {
    setSubmitError('')
    try {
      await usuarioRepository.create(data)
      onCreated()
      closeDialogOf(formRef.current)
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : 'No se pudo crear el usuario. Intente de nuevo.')
    }
  }

  return (
    <ModalDialog labelledBy={`${uid}-titulo`} onClose={onClose} busy={isSubmitting}>
      <h2 id={`${uid}-titulo`} className="text-2xl font-semibold text-primary">
        Crear usuario
      </h2>
      <p className="mt-2 text-muted-foreground">
        Entregue la contraseña inicial a la persona y pídale cambiarla en Perfil.
      </p>
      <form ref={formRef} onSubmit={(e) => void form.handleSubmit(handleValid)(e)} noValidate className="mt-4">
        <FieldGroup>
          {FIELDS.map(({ name, label, type }) => (
            <Controller
              key={name}
              name={name}
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${uid}-${name}`}>
                    {label} <span aria-hidden="true">*</span>
                  </FieldLabel>
                  <Input
                    {...field}
                    id={`${uid}-${name}`}
                    type={type}
                    autoComplete={name === 'password' ? 'new-password' : 'off'}
                    required
                    aria-required="true"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          ))}
          <Controller
            name="rol"
            control={form.control}
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor={`${uid}-rol`}>Rol</FieldLabel>
                <NativeSelect {...field} id={`${uid}-rol`} className="w-full">
                  {ROLES.map((rol) => (
                    <NativeSelectOption key={rol} value={rol}>
                      {ROL_LABELS[rol]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            )}
          />
          {submitError && (
            <p role="alert" className="font-semibold text-destructive">
              {submitError}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={(e) => closeDialogOf(e.currentTarget)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
              {isSubmitting ? 'Creando…' : 'Crear usuario'}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </ModalDialog>
  )
}
