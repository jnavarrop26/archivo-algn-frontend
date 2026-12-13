import { useCallback } from 'react'
import { useAsync } from '../../shared/useAsync.ts'
import type { Expediente } from './model.ts'
import { expedienteRepository } from './repository.ts'

const load = () => expedienteRepository.list()

export function useExpedientes() {
  const { state, retry, update } = useAsync(load)
  const addItem = useCallback((item: Expediente) => update((items) => [item, ...items]), [update])
  return { state, retry, addItem }
}
