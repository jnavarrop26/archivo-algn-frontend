import { USER_IDS } from '../usuarios/mockData.ts'
import { DEPARTAMENTOS } from './colombia.ts'
import { CLASIFICACIONES, type ClasificacionExpediente, type Documento, type Expediente, type TipoDocumento } from './model.ts'

export const MOCK_EXPEDIENTES: Expediente[] = [
  {
    id: '3f6c1a52-8b7e-4d1c-9a21-5e0f7c2d4a01',
    radicado: '2025-00124',
    cliente: 'Constructora Andina S.A.S.',
    descripcion: 'Proceso ejecutivo por incumplimiento de contrato de obra civil.',
    clasificacion: 'CIVIL',
    departamento: 'Antioquia',
    ciudad: 'Medellín',
    estado: 'ACTIVO',
    createdAt: '2025-02-11T14:20:00Z',
    updatedAt: '2026-11-28T09:45:00Z',
  },
  {
    id: '9b2d4e77-1c3a-4f58-8d6b-2a7e9c10b302',
    radicado: '2024-00871',
    cliente: 'María Fernanda Ospina',
    descripcion: 'Sucesión intestada y partición de bienes.',
    clasificacion: 'CIVIL',
    departamento: 'Caldas',
    ciudad: 'Manizales',
    estado: 'ACTIVO',
    createdAt: '2024-08-03T10:05:00Z',
    updatedAt: '2026-12-01T16:10:00Z',
  },
  {
    id: 'c41a8f90-6d2b-4a3e-b5f7-7d1e3a9c6b03',
    radicado: '2023-00455',
    cliente: 'Transportes del Valle Ltda.',
    descripcion: 'Demanda laboral por reconocimiento de prestaciones sociales.',
    clasificacion: 'LABORAL',
    departamento: 'Valle del Cauca',
    ciudad: 'Cali',
    estado: 'CERRADO',
    createdAt: '2023-05-19T08:30:00Z',
    updatedAt: '2026-06-14T11:00:00Z',
  },
  {
    id: 'd7e5b3c1-4a9f-4e62-8c10-9f2a6b8d1e04',
    radicado: '2022-01302',
    cliente: 'Inversiones Pacífico S.A.',
    descripcion: 'Arbitraje comercial por disolución de sociedad.',
    clasificacion: 'CIVIL',
    departamento: 'Valle del Cauca',
    ciudad: 'Buenaventura',
    estado: 'ARCHIVADO',
    createdAt: '2022-11-07T15:45:00Z',
    updatedAt: '2025-03-22T13:25:00Z',
  },
  {
    id: 'e8f6c4d2-5b0a-4f73-9d21-0a3b7c9e2f05',
    radicado: '2025-00640',
    cliente: 'Carlos Andrés Restrepo',
    descripcion: 'Acción de tutela por derecho de petición.',
    clasificacion: 'ADMINISTRATIVO',
    departamento: 'Santander',
    ciudad: 'Bucaramanga',
    estado: 'CERRADO',
    createdAt: '2025-06-02T09:15:00Z',
    updatedAt: '2025-09-18T17:40:00Z',
  },
  {
    id: 'f9a7d5e3-6c1b-4a84-ae32-1b4c8d0f3a06',
    radicado: '2026-00098',
    cliente: 'Fundación Educar Futuro',
    descripcion: 'Asesoría en régimen tributario especial y reforma estatutaria.',
    clasificacion: 'ADMINISTRATIVO',
    departamento: 'Bogotá D.C.',
    ciudad: 'Bogotá D.C.',
    estado: 'ACTIVO',
    createdAt: '2026-01-26T12:00:00Z',
    updatedAt: '2026-11-30T08:20:00Z',
  },
]

/**
 * Mock assignment: expediente id -> ids of the users working on it. Only ADMIN
 * sees expedientes regardless of this map.
 */
export const MOCK_ASIGNACIONES: Record<string, string[]> = {
  [MOCK_EXPEDIENTES[0].id]: [USER_IDS.laura, USER_IDS.pedro],
  [MOCK_EXPEDIENTES[1].id]: [USER_IDS.laura],
  [MOCK_EXPEDIENTES[2].id]: [USER_IDS.pedro],
  [MOCK_EXPEDIENTES[3].id]: [USER_IDS.diego],
  [MOCK_EXPEDIENTES[4].id]: [USER_IDS.pedro],
  [MOCK_EXPEDIENTES[5].id]: [USER_IDS.laura],
}

const PDF = 'application/pdf'
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const E = {
  constructora: MOCK_EXPEDIENTES[0].id,
  sucesion: MOCK_EXPEDIENTES[1].id,
  transportes: MOCK_EXPEDIENTES[2].id,
  inversiones: MOCK_EXPEDIENTES[3].id,
  tutela: MOCK_EXPEDIENTES[4].id,
  fundacion: MOCK_EXPEDIENTES[5].id,
}

/** Deterministic fake SHA-256 (64 hex chars) so mock data stays stable. */
function fakeSha256(seed: number): string {
  let x = seed * 2654435761 + 12345
  let out = ''
  while (out.length < 64) {
    x = (x * 1103515245 + 12345) % 2147483648
    out += x.toString(16).padStart(8, '0')
  }
  return out.slice(0, 64)
}

/** Mock data only: guesses the tipo from the file name. The backend receives it explicitly. */
function tipoDesdeNombre(nombre: string): TipoDocumento {
  const n = nombre.toLowerCase()
  if (n.includes('demanda')) return 'DEMANDA'
  if (n.includes('poder')) return 'PODER'
  if (n.includes('sentencia')) return 'SENTENCIA'
  if (n.includes('auto')) return 'AUTO'
  if (n.includes('contrato') || n.includes('escritura')) return 'CONTRATO'
  if (n.includes('fotograf') || n.includes('registro')) return 'PRUEBA'
  return 'OTRO'
}

function doc(
  n: number,
  expedienteId: string,
  nombre: string,
  mime: string,
  tamano: number,
  subidoPor: string,
  createdAt: string,
): Documento {
  return {
    id: `a1000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    expedienteId,
    nombre,
    tipo: tipoDesdeNombre(nombre),
    // Mock only: some documents belong to a Casación process inside the same expediente.
    categoria: n % 3 === 0 ? 'CASACION' : (MOCK_EXPEDIENTES.find((e) => e.id === expedienteId)?.clasificacion ?? null),
    mime,
    tamano,
    sha256: fakeSha256(n),
    subidoPor,
    createdAt,
  }
}

const { laura, pedro, ana } = USER_IDS

export const MOCK_DOCUMENTOS: Documento[] = [
  doc(1, E.constructora, 'Demanda_ejecutiva.pdf', PDF, 2_457_600, laura, '2025-02-12T10:00:00Z'),
  doc(2, E.constructora, 'Contrato_de_obra.docx', DOCX, 148_320, laura, '2025-02-12T10:05:00Z'),
  doc(3, E.sucesion, 'Registro_civil_causante.pdf', PDF, 532_480, pedro, '2024-08-04T09:30:00Z'),
  doc(4, E.sucesion, 'Inventario_de_bienes.xlsx', XLSX, 84_992, pedro, '2024-09-15T14:12:00Z'),
  doc(5, E.transportes, 'Sentencia_primera_instancia.pdf', PDF, 1_048_576, laura, '2026-05-30T16:45:00Z'),
  doc(6, E.fundacion, 'Estatutos_vigentes.pdf', PDF, 392_192, ana, '2026-02-02T11:20:00Z'),
  doc(7, E.constructora, 'Acta_de_avance_01.pdf', PDF, 710_400, laura, '2025-03-04T09:10:00Z'),
  doc(8, E.constructora, 'Acta_de_avance_02.pdf', PDF, 698_880, laura, '2025-04-07T09:40:00Z'),
  doc(9, E.constructora, 'Fotografias_obra.zip', 'application/zip', 18_874_368, pedro, '2025-04-10T15:30:00Z'),
  doc(10, E.constructora, 'Liquidacion_de_perjuicios.xlsx', XLSX, 121_856, ana, '2026-09-18T08:55:00Z'),
  doc(11, E.constructora, 'Poder_especial.pdf', PDF, 215_040, laura, '2026-11-02T10:15:00Z'),
  doc(12, E.sucesion, 'Escritura_inmueble_calle_45.pdf', PDF, 3_145_728, pedro, '2024-10-01T13:00:00Z'),
  doc(13, E.sucesion, 'Avaluo_catastral.pdf', PDF, 402_432, pedro, '2024-11-12T11:45:00Z'),
  doc(14, E.sucesion, 'Cedula_heredero_1.jpg', 'image/jpeg', 1_572_864, pedro, '2024-08-05T16:20:00Z'),
  doc(15, E.sucesion, 'Acta_de_reunion_herederos.docx', DOCX, 66_560, laura, '2026-11-24T17:05:00Z'),
  doc(16, E.transportes, 'Demanda_laboral.pdf', PDF, 905_216, laura, '2023-05-22T10:30:00Z'),
  doc(17, E.transportes, 'Liquidacion_prestaciones.xlsx', XLSX, 97_280, ana, '2023-06-15T09:00:00Z'),
  doc(18, E.transportes, 'Contestacion_demanda.docx', DOCX, 184_320, laura, '2023-08-30T14:10:00Z'),
  doc(19, E.transportes, 'Auto_admisorio.pdf', PDF, 256_000, pedro, '2023-06-01T12:00:00Z'),
  doc(20, E.inversiones, 'Laudo_arbitral.pdf', PDF, 4_718_592, ana, '2025-02-10T15:00:00Z'),
  doc(21, E.inversiones, 'Pacto_arbitral.pdf', PDF, 330_752, ana, '2022-11-09T10:00:00Z'),
  doc(22, E.inversiones, 'Correspondencia_socios.eml', 'message/rfc822', 24_576, pedro, '2023-01-18T08:30:00Z'),
  doc(23, E.tutela, 'Escrito_de_tutela.docx', DOCX, 73_728, laura, '2025-06-02T11:00:00Z'),
  doc(24, E.tutela, 'Derecho_de_peticion.pdf', PDF, 189_440, laura, '2025-06-02T11:10:00Z'),
  doc(25, E.tutela, 'Fallo_de_tutela.pdf', PDF, 612_352, pedro, '2025-09-17T16:00:00Z'),
  doc(26, E.tutela, 'Notas_de_la_audiencia.txt', 'text/plain', 8_192, laura, '2025-07-01T10:20:00Z'),
  doc(27, E.fundacion, 'Certificado_de_existencia.pdf', PDF, 143_360, ana, '2026-02-03T09:00:00Z'),
  doc(28, E.fundacion, 'Borrador_reforma_estatutaria.docx', DOCX, 112_640, ana, '2026-11-26T14:30:00Z'),
  doc(29, E.fundacion, 'Solicitud_regimen_especial.pdf', PDF, 521_216, laura, '2026-10-08T10:50:00Z'),
  doc(30, E.fundacion, 'Firma_representante_legal.png', 'image/png', 245_760, ana, '2026-02-04T12:40:00Z'),
]

// ---------------------------------------------------------------------------
// Generated bulk data (deterministic) so lists, filters and pagination have
// realistic volume. The six hand-written expedientes above stay first.
// ---------------------------------------------------------------------------

const GENERATED_COUNT = 100

/** Small seeded PRNG (mulberry32) so the data is identical on every load. */
function seededRandom(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = seededRandom(20261208)
const pick = <T,>(items: readonly T[]): T => items[Math.floor(rand() * items.length)]
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1))

const NOMBRES = ['Juan', 'Camila', 'Andrés', 'Valentina', 'Sebastián', 'Daniela', 'Santiago', 'Laura', 'Mateo', 'Paula', 'Felipe', 'Natalia', 'Julián', 'Mariana', 'Esteban', 'Carolina', 'Nicolás', 'Juliana', 'Alejandro', 'Sara']
const APELLIDOS = ['Gómez', 'Rodríguez', 'Martínez', 'López', 'García', 'Ramírez', 'Torres', 'Vargas', 'Castro', 'Rojas', 'Moreno', 'Jiménez', 'Herrera', 'Ortiz', 'Mendoza', 'Cárdenas', 'Pardo', 'Quintero', 'Zapata', 'Arango']
const EMPRESAS = ['Constructora', 'Inversiones', 'Transportes', 'Comercializadora', 'Agroindustrial', 'Servicios', 'Soluciones', 'Clínica', 'Grupo', 'Distribuidora']
const SUFIJOS = ['Del Norte S.A.S.', 'Andina Ltda.', 'Pacífico S.A.', 'Los Andes S.A.S.', 'Caribe S.A.S.', 'Orinoquía Ltda.', 'Central S.A.', 'Del Sur S.A.S.']

const DESCRIPCIONES: Record<ClasificacionExpediente, readonly string[]> = {
  PENAL: ['Defensa técnica en proceso por fraude procesal.', 'Representación de víctima en proceso por abuso de confianza.', 'Defensa en proceso por falsedad en documento privado.'],
  ADMINISTRATIVO: ['Nulidad y restablecimiento del derecho contra acto administrativo.', 'Acción de reparación directa por daño antijurídico.', 'Controversia contractual con entidad estatal.'],
  CIVIL: ['Proceso ejecutivo por incumplimiento de contrato.', 'Proceso de pertenencia sobre inmueble urbano.', 'Responsabilidad civil contractual por perjuicios.'],
  MEDICO: ['Responsabilidad médica por presunta falla en el servicio.', 'Reclamación por mala praxis en procedimiento quirúrgico.', 'Acción contra EPS por negación de tratamiento.'],
  LABORAL: ['Reconocimiento de prestaciones sociales e indemnización.', 'Reintegro por despido sin justa causa.', 'Ordinario laboral por contrato realidad.'],
  DISCIPLINARIO: ['Defensa en investigación disciplinaria ante la Procuraduría.', 'Descargos en proceso disciplinario de servidor público.', 'Recurso de apelación contra fallo disciplinario.'],
  CASACION: ['Recurso extraordinario de casación civil.', 'Demanda de casación contra sentencia del Tribunal Superior.', 'Casación penal por violación indirecta de la ley sustancial.'],
  CORTE_INTERAMERICANA_DH: ['Petición ante la Comisión Interamericana por desaparición forzada.', 'Caso ante la Corte IDH por violación al debido proceso.', 'Medidas cautelares ante el Sistema Interamericano.'],
  EXTINCION_DOMINIO: ['Oposición a demanda de extinción de dominio sobre inmueble.', 'Defensa de tercero de buena fe en extinción de dominio.', 'Recurso contra fallo de extinción de dominio.'],
}

const ESTADOS_PESADOS = ['ACTIVO', 'ACTIVO', 'ACTIVO', 'ACTIVO', 'CERRADO', 'CERRADO', 'ARCHIVADO'] as const

const DEPARTAMENTO_NOMBRES = Object.keys(DEPARTAMENTOS)
const END_OF_MOCK_TIME = Date.parse('2026-12-05T18:00:00Z')

function generateExpedientes(count: number): Expediente[] {
  const out: Expediente[] = []
  for (let i = 0; i < count; i++) {
    const clasificacion = pick(CLASIFICACIONES)
    const departamento = pick(DEPARTAMENTO_NOMBRES)
    const ciudad = pick(DEPARTAMENTOS[departamento])
    const createdMs = Date.parse('2022-01-10T08:00:00Z') + rand() * (Date.parse('2026-11-20T18:00:00Z') - Date.parse('2022-01-10T08:00:00Z'))
    const updatedMs = Math.min(END_OF_MOCK_TIME, createdMs + rand() * (END_OF_MOCK_TIME - createdMs))
    const year = new Date(createdMs).getUTCFullYear()
    const esEmpresa = rand() < 0.4
    out.push({
      id: `b2000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
      radicado: `${year}-${String(1000 + i * 13).padStart(5, '0')}`,
      cliente: esEmpresa
        ? `${pick(EMPRESAS)} ${pick(SUFIJOS)}`
        : `${pick(NOMBRES)} ${pick(APELLIDOS)} ${pick(APELLIDOS)}`,
      descripcion: pick(DESCRIPCIONES[clasificacion]),
      clasificacion,
      departamento,
      ciudad,
      estado: pick(ESTADOS_PESADOS),
      createdAt: new Date(createdMs).toISOString(),
      updatedAt: new Date(updatedMs).toISOString(),
    })
  }
  return out
}

const DOC_TIPOS: readonly [string, string, string, number, number][] = [
  ['Demanda', '.pdf', PDF, 300_000, 3_000_000],
  ['Poder_especial', '.pdf', PDF, 100_000, 400_000],
  ['Contestacion', '.docx', DOCX, 60_000, 300_000],
  ['Pruebas_documentales', '.pdf', PDF, 800_000, 9_000_000],
  ['Liquidacion', '.xlsx', XLSX, 40_000, 200_000],
  ['Auto_admisorio', '.pdf', PDF, 100_000, 500_000],
  ['Memorial', '.docx', DOCX, 30_000, 150_000],
  ['Sentencia', '.pdf', PDF, 400_000, 2_500_000],
]

const generated = generateExpedientes(GENERATED_COUNT)
MOCK_EXPEDIENTES.push(...generated)

let nextDocNumber = 1000
const uploaders = [laura, pedro, ana]
for (const e of generated) {
  // Assignment: mostly one of the two working users, sometimes both.
  const r = rand()
  MOCK_ASIGNACIONES[e.id] = r < 0.4 ? [laura] : r < 0.8 ? [pedro] : [laura, pedro]

  const docCount = int(1, 3)
  const baseMs = Date.parse(e.createdAt)
  const spanMs = Date.parse(e.updatedAt) - baseMs
  for (let d = 0; d < docCount; d++) {
    const [nombre, ext, mime, min, max] = pick(DOC_TIPOS)
    MOCK_DOCUMENTOS.push(
      doc(
        nextDocNumber++,
        e.id,
        `${nombre}_${e.radicado}${ext}`,
        mime,
        int(min, max),
        pick(uploaders),
        new Date(baseMs + rand() * spanMs).toISOString(),
      ),
    )
  }
}
