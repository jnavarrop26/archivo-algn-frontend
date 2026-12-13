import { NfcConfig } from './NfcConfig.tsx'

export function AjustesView() {
  return (
    <section aria-labelledby="ajustes-titulo">
      <h1 id="ajustes-titulo" className="text-4xl font-semibold text-primary">
        Ajustes
      </h1>
      <NfcConfig />
    </section>
  )
}
