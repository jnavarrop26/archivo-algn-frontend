import { useId, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { closeDialogOf } from '../../shared/ui/dialog.ts'
import { ModalDialog } from '../../shared/ui/ModalDialog.tsx'
import { BOGOTA, ciudadesDe, DEPARTAMENTO_NOMBRES } from './colombia.ts'
import { CLASIFICACION_LABELS, CLASIFICACIONES, type ExpedienteInput } from './model.ts'
import { DuplicateRadicadoError } from './repository.ts'

const formSchema = z.object({
  radicado: z
    .string()
    .trim()
    .min(1, 'Ingrese el radicado.')
    .max(40, 'El radicado no puede superar 40 caracteres.'),
  cliente: z
    .string()
    .trim()
    .min(1, 'Ingrese el nombre del cliente.')
    .max(160, 'El cliente no puede superar 160 caracteres.'),
  // The empty select value is a string; the parsed output is the enum.
  clasificacion: z.string().pipe(z.enum(CLASIFICACIONES, 'Seleccione la clasificación.')),
  departamento: z.string().min(1, 'Seleccione el departamento.'),
  ciudad: z
    .string()
    .trim()
    .min(1, 'Ingrese la ciudad o municipio.')
    .max(80, 'La ciudad no puede superar 80 caracteres.'),
  descripcion: z
    .string()
    .trim()
    .min(1, 'Ingrese una descripción.')
    .max(2000, 'La descripción no puede superar 2000 caracteres.'),
})

type FormValues = z.input<typeof formSchema>
type FieldName = keyof FormValues

const FIELDS: FieldName[] = ['radicado', 'cliente', 'clasificacion', 'departamento', 'ciudad', 'descripcion']

const FIELD_LABELS: Record<FieldName, string> = {
  radicado: 'Radicado',
  cliente: 'Cliente',
  clasificacion: 'Clasificación',
  departamento: 'Departamento',
  ciudad: 'Ciudad o municipio',
  descripcion: 'Descripción',
}

interface Props {
  onSubmit: (input: ExpedienteInput) => Promise<void>
  onClose: () => void
}

export function ExpedienteFormDialog({ onSubmit, onClose }: Props) {
  const uid = useId()
  const id = (name: string) => `${uid}-${name}`
  const form = useForm<FormValues, unknown, z.output<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: 'onTouched',
    defaultValues: {
      radicado: '',
      cliente: '',
      clasificacion: '',
      departamento: '',
      ciudad: '',
      descripcion: '',
    },
  })
  const [showSummary, setShowSummary] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const summaryRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const { errors, isSubmitting } = form.formState
  const departamento = useWatch({ control: form.control, name: 'departamento' })
  const errorEntries = FIELDS.filter((f) => errors[f])
  const titleId = id('title')

  async function handleValid(data: z.output<typeof formSchema>) {
    setShowSummary(false)
    setSubmitError('')
    try {
      await onSubmit(data)
      closeDialogOf(formRef.current)
    } catch (error) {
      if (error instanceof DuplicateRadicadoError) {
        form.setError('radicado', { message: 'Ya existe un expediente con este radicado.' })
        requestAnimationFrame(() => form.setFocus('radicado'))
      } else {
        setSubmitError('No se pudo registrar el expediente. Intente de nuevo.')
      }
    }
  }

  function handleInvalid() {
    setShowSummary(true)
    requestAnimationFrame(() => summaryRef.current?.focus())
  }

  return (
    <ModalDialog labelledBy={titleId} onClose={onClose} busy={isSubmitting}>
      <h2 id={titleId} className="text-2xl font-semibold text-primary">
        Registrar expediente
      </h2>

      <form
        ref={formRef}
        onSubmit={(e) => void form.handleSubmit(handleValid, handleInvalid)(e)}
        noValidate
        className="mt-4"
      >
        <FieldGroup>
          {showSummary && errorEntries.length > 0 && (
            <div
              ref={summaryRef}
              tabIndex={-1}
              role="alert"
              className="rounded-control border border-destructive/50 bg-card p-3 text-destructive"
            >
              <p className="font-semibold">Revise los siguientes campos:</p>
              <ul className="mt-1 list-disc pl-5">
                {errorEntries.map((f) => (
                  <li key={f}>
                    <a
                      href={`#${id(f)}`}
                      className="underline"
                      onClick={(ev) => {
                        ev.preventDefault()
                        form.setFocus(f)
                      }}
                    >
                      {FIELD_LABELS[f]}: {errors[f]?.message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Controller
            name="radicado"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={id('radicado')}>
                  Radicado <span aria-hidden="true">*</span>
                </FieldLabel>
                <Input
                  {...field}
                  id={id('radicado')}
                  required
                  aria-required="true"
                  aria-invalid={fieldState.invalid}
                  autoComplete="off"
                  placeholder="Ej. 2025-00124"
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
            name="cliente"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={id('cliente')}>
                  Cliente <span aria-hidden="true">*</span>
                </FieldLabel>
                <Input
                  {...field}
                  id={id('cliente')}
                  required
                  aria-required="true"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Controller
            name="clasificacion"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={id('clasificacion')}>
                  Clasificación <span aria-hidden="true">*</span>
                </FieldLabel>
                <NativeSelect
                  {...field}
                  id={id('clasificacion')}
                  required
                  aria-required="true"
                  aria-invalid={fieldState.invalid}
                  className="w-full"
                >
                  <NativeSelectOption value="">Seleccione…</NativeSelectOption>
                  {CLASIFICACIONES.map((c) => (
                    <NativeSelectOption key={c} value={c}>
                      {CLASIFICACION_LABELS[c]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              name="departamento"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={id('departamento')}>
                    Departamento <span aria-hidden="true">*</span>
                  </FieldLabel>
                  <NativeSelect
                    {...field}
                    id={id('departamento')}
                    required
                    aria-required="true"
                    aria-invalid={fieldState.invalid}
                    className="w-full"
                    onChange={(e) => {
                      field.onChange(e)
                      // Bogotá is both department and city; otherwise a stale city would be wrong.
                      form.setValue('ciudad', e.target.value === BOGOTA ? BOGOTA : '', {
                        shouldValidate: Boolean(form.formState.errors.ciudad),
                      })
                    }}
                  >
                    <NativeSelectOption value="">Seleccione…</NativeSelectOption>
                    {DEPARTAMENTO_NOMBRES.map((d) => (
                      <NativeSelectOption key={d} value={d}>
                        {d}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            <Controller
              name="ciudad"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={id('ciudad')}>
                    Ciudad o municipio <span aria-hidden="true">*</span>
                  </FieldLabel>
                  <Input
                    {...field}
                    id={id('ciudad')}
                    required
                    aria-required="true"
                    aria-invalid={fieldState.invalid}
                    autoComplete="off"
                    list={id('ciudades')}
                    disabled={!departamento}
                  />
                  <datalist id={id('ciudades')}>
                    {ciudadesDe(departamento).map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                  {!departamento && !fieldState.invalid && (
                    <FieldDescription>Primero seleccione el departamento.</FieldDescription>
                  )}
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </div>

          <Controller
            name="descripcion"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={id('descripcion')}>
                  Descripción <span aria-hidden="true">*</span>
                </FieldLabel>
                <Textarea
                  {...field}
                  id={id('descripcion')}
                  rows={4}
                  required
                  aria-required="true"
                  aria-invalid={fieldState.invalid}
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

          <Field orientation="horizontal" className="justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={(e) => closeDialogOf(e.currentTarget)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
              {isSubmitting ? 'Registrando…' : 'Registrar'}
            </Button>
          </Field>
        </FieldGroup>
      </form>
    </ModalDialog>
  )
}
