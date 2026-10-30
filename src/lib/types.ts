export type EstadoEtapa = 'activo' | 'en_desarrollo'
export type EstadoActivo = 'operativo' | 'observado' | 'fuera_de_servicio'
export type Rol = 'admin' | 'delegado'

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
  activo_id: number
  fecha: string
  sintoma: string
  causa_raiz: string | null
  accion: string | null
  horas_parada: number | null
  maquina_parada: boolean
  reportado_por: string | null
}

export type NuevaFalla = Omit<Falla, 'id' | 'fecha'>

export interface Perfil {
  user_id: string
  email: string | null
  nombre: string | null
  rol: Rol | null
  etapa_id: number | null
}

export interface Catalogo {
  etapas: Etapa[]
  sistemas: Sistema[]
  activos: Activo[]
}
