export type EstadoEtapa = 'activo' | 'en_desarrollo'
export type EstadoActivo = 'operativo' | 'observado' | 'fuera_de_servicio'
export type Rol = 'admin' | 'delegado' | 'trabajador'
export type EstadoFalla = 'abierta' | 'en_atencion' | 'resuelta'

export interface Etapa {
  id: number
  codigo: string
  nombre: string
  orden: number
  estado: EstadoEtapa
  descripcion: string | null
  explicacion: string | null
  entrada: string | null
  salida: string | null
}

export interface Sistema {
  id: number
  codigo: string
  nombre: string
  etapa_id: number
  orden: number
  descripcion: string | null
  explicacion: string | null
}

export interface Activo {
  id: number
  inv_id: number | null
  sap: number | null
  sap_padre: number | null
  clasificacion: 'equipo' | 'item'
  familia: string | null
  descripcion: string
  placa: string | null
  marca: string | null
  modelo: string | null
  serie: string | null
  linea: string | null
  sistema_id: number
  dato_tecnico: string | null
  valor: number | null
  unidad_medida: string | null
  tipo_dato: string | null
  potencia_kw: number | null
  observacion: string | null
  inventariador: string | null
  fecha_registro: string | null
  foto_url: string | null
  pendientes: string | null
  estado: EstadoActivo
}

export interface Falla {
  id: number
  /** área del reporte (siempre) */
  etapa_id: number
  /** máquina (opcional: basta con el área) */
  activo_id: number | null
  fecha: string
  sintoma: string
  detalle: string | null
  causa_raiz: string | null
  accion: string | null
  horas_parada: number | null
  maquina_parada: boolean
  estado: EstadoFalla
  audio_path: string | null
  audio_segundos: number | null
  reportado_por: string | null
  reportado_celular: string | null
  reportado_email: string | null
  atendido_por: string | null
  atendido_en: string | null
  solucion: string | null
  resuelto_por: string | null
  resuelto_en: string | null
  created_by?: string | null
}

/** Lo que manda la app al reportar; quién reportó lo completa la base de datos. */
export type NuevaFalla = Pick<Falla, 'etapa_id' | 'activo_id' | 'sintoma' | 'detalle' | 'causa_raiz' | 'accion' | 'horas_parada' | 'maquina_parada' | 'audio_path' | 'audio_segundos'>

export interface Perfil {
  user_id: string
  email: string | null
  nombre: string | null
  celular: string | null
  tipo_documento?: string | null
  numero_documento?: string | null
  rol: Rol | null
  etapa_id: number | null
}

export interface Catalogo {
  etapas: Etapa[]
  sistemas: Sistema[]
  activos: Activo[]
}

/** Comentario dentro de un reporte (explica qué sucedió, qué se revisó, etc.). */
export interface Comentario {
  id: number
  falla_id: number
  texto: string
  autor: string | null
  created_by: string | null
  created_at: string
}
