import { useId, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { toLocalInputValue } from '../../shared/format.ts'
import { closeDialogOf } from '../../shared/ui/dialog.ts'
import { ModalDialog } from '../../shared/ui/ModalDialog.tsx'
import { TIPO_LABELS, TIPOS_EVENTO, type EventoInput, type ExpedienteEvento } from './model.ts'

const formSchema = z.object({
  tipo: z.enum(TIPOS_EVENTO),
  titulo: z
    .string()
    .trim()
    .min(1, 'Ingrese un título.')
    .max(120, 'El título no puede superar 120 caracteres.'),
  fecha: z.string().min(1, 'Seleccione la fecha.'),
  hora: z.string().min(1, 'Seleccione la hora.'),
  lugar: z.string().trim().max(160, 'El lugar no puede superar 160 caracteres.'),
  notas: z.string().trim().max(4000, 'Las notas no pueden superar 4000 caracteres.'),
})

type FormValues = z.input<typeof formSchema>
type TextFieldName = Exclude<keyof FormValues, 'tipo'>

const FIELDS: TextFieldName[] = ['titulo', 'fecha', 'hora', 'lugar', 'notas']

const FIELD_LABELS: Record<TextFieldName, string> = {
  titulo: 'Título',
  fecha: 'Fecha',
  hora: 'Hora',
  lugar: 'Lugar',
  notas: 'Notas',
}

const INPUT_TYPES = { titulo: 'text', fecha: 'date', lugar: 'text' } as const
const REQUIRED: ReadonlySet<TextFieldName> = new Set(['titulo', 'fecha', 'hora'])

/** Every quarter of an hour of the day, as `HH:mm`. */
const HORAS = Array.from({ length: 24 * 4 }, (_, i) => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(i / 4))}:${pad((i % 4) * 15)}`
})

/** `14:30` -> `2:30 p. m.` */
function etiquetaHora(hora: string): string {
  const [h, m] = hora.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`
}

interface Props {
  /** Existing event when editing; undefined when creating. */
  evento?: ExpedienteEvento
  onSubmit: (input: EventoInput) => Promise<void>
  onClose: () => void
}

export function EventoFormDialog({ evento, onSubmit, onClose }: Props) {
  const uid = useId()
  const id = (name: string) => `${uid}-${name}`
  const horaInicial = evento ? toLocalInputValue(evento.fechaHora).slice(11) : ''
  // An event saved at another minute keeps its time unless the user picks a new one.
  const horas = !horaInicial || HORAS.includes(horaInicial) ? HORAS : [horaInicial, ...HORAS]
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onTouched',
    defaultValues: {
      tipo: evento?.tipo ?? 'REUNION',
      titulo: evento?.titulo ?? '',
      fecha: evento ? toLocalInputValue(evento.fechaHora).slice(0, 10) : '',
      hora: horaInicial,
      lugar: evento?.lugar ?? '',
      notas: evento?.notas ?? '',
    },
  })
  const [showSummary, setShowSummary] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const summaryRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const { errors, isSubmitting } = form.formState
  const errorEntries = FIELDS.filter((f) => errors[f])
  const titleId = id('title')

  async function handleValid(data: z.output<typeof formSchema>) {
    setShowSummary(false)
    setSubmitError('')
    try {
      const { fecha, hora, ...rest } = data
      await onSubmit({
        ...rest,
        fechaHora: new Date(`${fecha}T${hora}`).toISOString(),
        lugar: data.lugar || undefined,
      })
      closeDialogOf(formRef.current)
    } catch {
      setSubmitError('No se pudo guardar el evento. Intente de nuevo.')
    }
  }

  function handleInvalid() {
    setShowSummary(true)
    // Wait for the summary to render, then move focus to it.
    requestAnimationFrame(() => summaryRef.current?.focus())
  }

  return (
    <ModalDialog labelledBy={titleId} onClose={onClose} busy={isSubmitting}>
      <h2 id={titleId} className="text-2xl font-semibold text-primary">
        {evento ? 'Editar evento' : 'Agregar evento'}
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
            name="tipo"
            control={form.control}
            render={({ field }) => (
              <fieldset>
                <legend className="mb-1 font-semibold">Tipo</legend>
                <div className="flex flex-wrap gap-3">
                  {TIPOS_EVENTO.map((t) => (
                    <label
                      key={t}
                      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-border px-4 has-[:checked]:border-primary has-[:checked]:bg-accent has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-primary"
                    >
                      <input
                        type="radio"
                        name={field.name}
                        value={t}
                        checked={field.value === t}
                        onChange={() => field.onChange(t)}
                        onBlur={field.onBlur}
                        className="size-4 accent-primary"
                      />
                      {TIPO_LABELS[t]}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          />

          {FIELDS.map((name) => (
            <Controller
              key={name}
              name={name}
              control={form.control}
              render={({ field, fieldState }) => {
                const required = REQUIRED.has(name)
                const shared = {
                  ...field,
                  id: id(name),
                  required,
                  'aria-required': required,
                  'aria-invalid': fieldState.invalid,
                }
                return (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={id(name)}>
                      {FIELD_LABELS[name]} {required && <span aria-hidden="true">*</span>}
                    </FieldLabel>
                    {name === 'notas' ? (
                      <Textarea {...shared} rows={5} className="py-3" />
                    ) : name === 'hora' ? (
                      <NativeSelect {...shared} className="w-full">
                        <NativeSelectOption value="">Seleccione…</NativeSelectOption>
                        {horas.map((h) => (
                          <NativeSelectOption key={h} value={h}>
                            {etiquetaHora(h)}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    ) : (
                      <Input {...shared} type={INPUT_TYPES[name]} />
                    )}
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )
              }}
            />
          ))}

          {submitError && (
            <p role="alert" className="font-semibold text-destructive">
              {submitError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={(e) => closeDialogOf(e.currentTarget)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
              {isSubmitting ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </ModalDialog>
  )
}
