import { documentoRepository } from '../documentos/repository.ts'
import { eventoRepository } from '../eventos/repository.ts'
import { expedienteRepository } from '../expedientes/repository.ts'
import { usuarioRepository } from '../usuarios/repository.ts'

export const loadExpedientes = () => expedienteRepository.list()
export const loadProximosEventos = () => eventoRepository.listUpcoming(5)
export const loadDocumentosRecientes = () => documentoRepository.listRecientes(5)

export async function loadResumenDespacho() {
  const [expedientes, usuarios, grupos] = await Promise.all([
    expedienteRepository.list(),
    usuarioRepository.list(),
    documentoRepository.listGroupedByExpediente(),
  ])
  const documentos = grupos.reduce((total, g) => total + g.documentos.length, 0)
  return { expedientes, usuarios, documentos }
}
