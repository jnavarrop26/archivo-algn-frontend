/**
 * Colombian departments with their capital and main municipalities.
 * Used as suggestions: the city field also accepts any other municipality.
 */
export const BOGOTA = 'Bogotá D.C.'

export const DEPARTAMENTOS: Readonly<Record<string, readonly string[]>> = {
  Amazonas: ['Leticia', 'Puerto Nariño'],
  Antioquia: ['Medellín', 'Bello', 'Itagüí', 'Envigado', 'Rionegro', 'Apartadó', 'Turbo', 'Caucasia', 'Sabaneta', 'Copacabana'],
  Arauca: ['Arauca', 'Saravena', 'Tame', 'Arauquita'],
  Atlántico: ['Barranquilla', 'Soledad', 'Malambo', 'Sabanalarga', 'Puerto Colombia', 'Baranoa'],
  [BOGOTA]: [BOGOTA],
  Bolívar: ['Cartagena de Indias', 'Magangué', 'Turbaco', 'Arjona', 'El Carmen de Bolívar', 'Mompós'],
  Boyacá: ['Tunja', 'Duitama', 'Sogamoso', 'Chiquinquirá', 'Paipa', 'Puerto Boyacá'],
  Caldas: ['Manizales', 'La Dorada', 'Chinchiná', 'Villamaría', 'Riosucio'],
  Caquetá: ['Florencia', 'San Vicente del Caguán', 'Puerto Rico'],
  Casanare: ['Yopal', 'Aguazul', 'Villanueva', 'Paz de Ariporo'],
  Cauca: ['Popayán', 'Santander de Quilichao', 'Puerto Tejada', 'Patía'],
  Cesar: ['Valledupar', 'Aguachica', 'Codazzi', 'La Jagua de Ibirico', 'Bosconia'],
  Chocó: ['Quibdó', 'Istmina', 'Tadó', 'Bahía Solano'],
  Córdoba: ['Montería', 'Cereté', 'Lorica', 'Sahagún', 'Montelíbano', 'Planeta Rica'],
  Cundinamarca: ['Soacha', 'Fusagasugá', 'Facatativá', 'Zipaquirá', 'Chía', 'Girardot', 'Mosquera', 'Madrid', 'Cajicá'],
  Guainía: ['Inírida'],
  Guaviare: ['San José del Guaviare', 'Calamar'],
  Huila: ['Neiva', 'Pitalito', 'Garzón', 'La Plata'],
  'La Guajira': ['Riohacha', 'Maicao', 'Uribia', 'Fonseca', 'San Juan del Cesar'],
  Magdalena: ['Santa Marta', 'Ciénaga', 'Fundación', 'El Banco', 'Plato'],
  Meta: ['Villavicencio', 'Acacías', 'Granada', 'Puerto López'],
  Nariño: ['Pasto', 'Tumaco', 'Ipiales', 'Túquerres'],
  'Norte de Santander': ['Cúcuta', 'Ocaña', 'Villa del Rosario', 'Pamplona', 'Los Patios'],
  Putumayo: ['Mocoa', 'Puerto Asís', 'Orito', 'Sibundoy'],
  Quindío: ['Armenia', 'Calarcá', 'Montenegro', 'La Tebaida'],
  Risaralda: ['Pereira', 'Dosquebradas', 'Santa Rosa de Cabal', 'La Virginia'],
  'San Andrés y Providencia': ['San Andrés', 'Providencia'],
  Santander: ['Bucaramanga', 'Floridablanca', 'Girón', 'Piedecuesta', 'Barrancabermeja', 'San Gil', 'Socorro'],
  Sucre: ['Sincelejo', 'Corozal', 'Sampués', 'San Marcos'],
  Tolima: ['Ibagué', 'Espinal', 'Melgar', 'Honda', 'Chaparral'],
  'Valle del Cauca': ['Cali', 'Palmira', 'Buenaventura', 'Tuluá', 'Buga', 'Cartago', 'Jamundí', 'Yumbo'],
  Vaupés: ['Mitú'],
  Vichada: ['Puerto Carreño', 'La Primavera'],
}

export const DEPARTAMENTO_NOMBRES: readonly string[] = Object.keys(DEPARTAMENTOS).sort((a, b) =>
  a.localeCompare(b, 'es'),
)

export function ciudadesDe(departamento: string): readonly string[] {
  return DEPARTAMENTOS[departamento] ?? []
}
