import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import RecorridoFase1 from '../components/RecorridoFase1'
import EntraSale from '../components/EntraSale'
import Icono from '../components/Icono'
import Ilustracion, { IlustracionSuelta } from '../components/Ilustracion'
import { useCatalogo } from '../lib/contexto'
import { ICONO_ETAPA } from '../lib/util'
import type { EstadoActivo, Etapa, Sistema } from '../lib/types'

/*
 * Flujograma completo de la Planta Callao.
 * Tres "caminos" de izquierda a derecha + los calderos que dan vapor:
 *   1. Pescado → harina   2. Líquido → aceite (producción)   3. Agua usada → tratamiento PAMA
 *   Del tratamiento PAMA salen dos líneas: sólidos → secadores y aceite → separación de aceite PAMA
 *   (segunda estación de aceite, independiente de la de producción).
 * Cada etapa es una tarjeta con ilustración y, dentro, sus sistemas en orden con su estado.
 */

const W = 240 // ancho de tarjeta
const H = 400 // alto de tarjeta
const IMG = 100 // alto de la ilustración
const ANCHO = 2500
const ALTO = 2010
const Y1 = 130 // fila del camino 1
const Y2 = 710 // fila del camino 2
const Y3 = 1250 // fila del camino 3

const COL = (i: number) => 60 + i * (W + 110) // columnas del camino principal

const POS: Record<string, { x: number; y: number }> = {
  DESCA: { x: COL(0), y: Y1 },
  RECEP: { x: COL(1), y: Y1 },
  COCCI: { x: COL(2), y: Y1 },
  PRENS: { x: COL(3), y: Y1 },
  SECAD: { x: COL(4), y: Y1 },
  MOLIE: { x: COL(5), y: Y1 },
  ENSAQ: { x: COL(6), y: Y1 },
  ACEIT: { x: COL(3), y: Y2 },
  EVAPO: { x: COL(4), y: Y2 },
  PAMA: { x: COL(1), y: Y3 },
  ACPAM: { x: COL(3), y: Y3 },
  CALDE: { x: COL(5), y: Y3 },
}

type Tipo = 'pescado' | 'liquido' | 'aceite' | 'agua' | 'vapor'
interface Flecha { d: string; tipo: Tipo; texto?: string; tx?: number; ty?: number; ancla?: 'start' | 'middle' | 'end' }

const cx = (c: string) => POS[c].x + W / 2
const ACEITE_X = COL(5) - 10 // donde empieza el TK de almacenamiento del aceite de producción
const ACEITE_PAMA_X = COL(3) + W + 50 // TK de almacenamiento del aceite PAMA, a la derecha de su estación
const Y_SOLIDOS_PAMA = 688 // por aquí cruzan los sólidos del PAMA hacia los secadores
const yFlecha = (c: string) => POS[c].y + 150 // altura del título: ahí se conectan las flechas horizontales
const der = (c: string) => POS[c].x + W
const izq = (c: string) => POS[c].x
const arr = (c: string) => POS[c].y
const aba = (c: string) => POS[c].y + H

const paso = (a: string, b: string, texto: string): Flecha => ({
  d: `M${der(a)},${yFlecha(a)} H${izq(b)}`, tipo: 'pescado', texto, tx: (der(a) + izq(b)) / 2, ty: yFlecha(a) - 14, ancla: 'middle',
})

const FLECHAS: Flecha[] = [
  // 1. pescado → harina
  paso('DESCA', 'RECEP', 'pescado'),
  paso('RECEP', 'COCCI', 'pesado'),
  paso('COCCI', 'PRENS', 'cocido'),
  paso('PRENS', 'SECAD', 'torta'),
  paso('SECAD', 'MOLIE', 'seca'),
  paso('MOLIE', 'ENSAQ', 'molida'),
  { d: `M${cx('ENSAQ')},${aba('ENSAQ')} V600`, tipo: 'pescado' },
  // 2. líquido → aceite
  { d: `M${cx('PRENS')},${aba('PRENS')} V${arr('ACEIT')}`, tipo: 'liquido', texto: 'licor\n(líquido)', tx: cx('PRENS') - 14, ty: 640, ancla: 'end' },
  { d: `M${der('ACEIT')},${yFlecha('ACEIT') + 30} H${izq('EVAPO')}`, tipo: 'liquido', texto: 'agua\nde cola', tx: (der('ACEIT') + izq('EVAPO')) / 2, ty: yFlecha('ACEIT') + 62, ancla: 'middle' },
  { d: `M${cx('EVAPO') + 40},${arr('EVAPO')} V${aba('SECAD')}`, tipo: 'liquido', texto: 'concentrado', tx: cx('EVAPO') + 50, ty: 660 },
  { d: `M${der('ACEIT') - 40},${arr('ACEIT')} V600 H${izq('SECAD') + 40} V${aba('SECAD')}`, tipo: 'liquido', texto: 'sólidos', tx: (der('ACEIT') + izq('SECAD')) / 2, ty: 590, ancla: 'middle' },
  { d: `M${cx('ACEIT')},${aba('ACEIT')} V1145 H${ACEITE_X - 30} V998 H${ACEITE_X}`, tipo: 'aceite', texto: 'aceite de pescado', tx: cx('EVAPO') - 55, ty: 1136, ancla: 'middle' },
  // 3. agua usada → tratamiento PAMA
  { d: `M${izq('DESCA') + 50},${aba('DESCA')} V${yFlecha('PAMA')} H${izq('PAMA')}`, tipo: 'agua', texto: 'agua de bombeo', tx: izq('DESCA') + 60, ty: 900 },
  { d: `M${cx('RECEP')},${aba('RECEP')} V${arr('PAMA')}`, tipo: 'agua', texto: 'agua con sangre\ny grasa', tx: cx('RECEP') - 12, ty: 960, ancla: 'end' },
  { d: `M${cx('PAMA')},${aba('PAMA')} V1675 H40`, tipo: 'agua', texto: 'agua limpia de vuelta al mar', tx: 60, ty: 1665 },
  // del tratamiento PAMA salen dos líneas independientes:
  // a) los sólidos recuperados van a los secadores
  { d: `M${der('PAMA') - 40},${arr('PAMA')} V${Y_SOLIDOS_PAMA} H${cx('SECAD')} V${aba('SECAD')}`, tipo: 'liquido', texto: 'sólidos\na secado', tx: der('PAMA') - 28, ty: 1000 },
  // b) el aceite y la grasa van a su propia separación de aceite (PAMA)
  { d: `M${der('PAMA')},${yFlecha('PAMA')} H${izq('ACPAM')}`, tipo: 'aceite', texto: 'aceite y grasa', tx: (der('PAMA') + izq('ACPAM')) / 2, ty: yFlecha('PAMA') - 14, ancla: 'middle' },
  { d: `M${der('ACPAM')},${yFlecha('ACPAM')} H${ACEITE_PAMA_X}`, tipo: 'aceite' },
  // vapor
  { d: `M${cx('CALDE') - 40},${arr('CALDE')} V1165 H${cx('EVAPO') + 70} V${aba('EVAPO')}`, tipo: 'vapor' },
  { d: `M${der('CALDE')},${yFlecha('CALDE')} H${ANCHO - 40} V45 H${cx('COCCI')} V${arr('COCCI')}`, tipo: 'vapor', texto: 'vapor', tx: ANCHO - 52, ty: 900, ancla: 'end' },
  { d: `M${cx('SECAD')},45 V${arr('SECAD')}`, tipo: 'vapor' },
]

/** Final del camino del pescado: los sacos de harina quedan almacenados en ruma, bajo Ensaque. */
const RUMA = { cx: cx('ENSAQ'), yArriba: 600 }

/** Las dos estaciones de aceite, después de las centrífugas, mandan su aceite a tanques (TK) de almacenamiento. */
const TANQUES: { x: number; yEntrada: number; sub: string }[] = [
  { x: ACEITE_X, yEntrada: 998, sub: 'aceite de producción' },
  { x: ACEITE_PAMA_X, yEntrada: yFlecha('ACPAM'), sub: 'aceite PAMA' },
]

const TRAZO: Record<Tipo, { color: string; ancho: number; guion?: string; nombre: string }> = {
  pescado: { color: '#1d5280', ancho: 6, nombre: 'Pescado → harina' },
  liquido: { color: '#c98a12', ancho: 5, nombre: 'Líquido (licor, agua de cola, concentrado)' },
  aceite: { color: '#8a5a00', ancho: 5, nombre: 'Aceite y grasa recuperada' },
  agua: { color: '#2f9fd8', ancho: 5, nombre: 'Agua usada' },
  vapor: { color: '#d0453a', ancho: 4, guion: '10 8', nombre: 'Vapor de los calderos' },
}

/** Largo aproximado de una flecha hecha con M/H/V (para que todas las partículas vayan a la misma velocidad). */
function largo(d: string) {
  let x = 0, y = 0, total = 0
  for (const [, cmd, a, b] of d.matchAll(/([MHV])\s*(-?[\d.]+)(?:,(-?[\d.]+))?/g)) {
    const n = Number(a)
    if (cmd === 'M') { x = n; y = Number(b) }
    else if (cmd === 'H') { total += Math.abs(n - x); x = n }
    else { total += Math.abs(n - y); y = n }
  }
  return total
}

const PEZ_MINI = 'M-12,0 q7,-7 17,0 q-10,7 -17,0 z M4,0 l7,-5.5 v11 z'

/** Partículas que viajan por la flecha: pececitos, gotas o vapor. */
function Particulas({ d, tipo }: { d: string; tipo: Tipo }) {
  const l = largo(d)
  const dur = Math.max(2.6, l / 120)
  const n = Math.max(1, Math.min(8, Math.round(l / 170)))
  return (
    <g className={`particulas p-${tipo}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <g key={i}>
          {tipo === 'pescado' ? <path d={PEZ_MINI} /> : tipo === 'vapor' ? <circle r="11" /> : <circle r="8.5" />}
          <animateMotion dur={`${dur}s`} begin={`${(-dur * i) / n}s`} repeatCount="indefinite" path={d} rotate={tipo === 'pescado' ? 'auto' : undefined} />
        </g>
      ))}
    </g>
  )
}

const CARRILES = [
  { y: 70, h: 490, titulo: '1  Camino del pescado: se vuelve harina (CHI)', clase: 'c1' },
  { y: 580, h: 590, titulo: '2  Camino del líquido: se saca el aceite de producción (CHI)', clase: 'c2' },
  { y: 1190, h: 510, titulo: '3  Camino del agua: tratamiento PAMA', clase: 'c3' },
  { y: 1720, h: 270, titulo: '4  Consumo Humano Directo (CHD): línea aparte', clase: 'c4' },
]

const ORDEN_TOUR = ['DESCA', 'RECEP', 'COCCI', 'PRENS', 'ACEIT', 'EVAPO', 'SECAD', 'MOLIE', 'ENSAQ', 'CALDE', 'PAMA', 'ACPAM']
const COLOR_ESTADO: Record<EstadoActivo, string> = { operativo: '#23955f', observado: '#d4870f', fuera_de_servicio: '#c63a2c' }

export default function Flujograma() {
  const [params, setParams] = useSearchParams()
  const vista = params.get('vista') === 'fase1' ? 'fase1' : 'planta'
  const verVista = (v: 'planta' | 'fase1') => setParams(v === 'fase1' ? { vista: 'fase1' } : {}, { replace: true })

  return (
    <>
      <div className="titulo-accion">
        <div>
          <h1>Flujograma de la planta</h1>
          <p className="muted">Cómo la anchoveta se convierte en harina y aceite. Mira todo el camino o entra al detalle, máquina por máquina.</p>
        </div>
      </div>

      <div className="pestanas grandes" role="tablist">
        <button type="button" role="tab" aria-selected={vista === 'planta'} className={vista === 'planta' ? 'activa' : ''} onClick={() => verVista('planta')}>
          <Icono nombre="flecha" tam={18} /> Toda la planta
        </button>
        <button type="button" role="tab" aria-selected={vista === 'fase1'} className={vista === 'fase1' ? 'activa' : ''} onClick={() => verVista('fase1')}>
          <Icono nombre="engranaje" tam={18} /> Detalle: Descarga y Recepción
        </button>
      </div>

      {vista === 'fase1' ? <RecorridoFase1 /> : <PlantaCompleta onDetalle={() => verVista('fase1')} />}
    </>
  )
}

/** Las 12 etapas en 3 caminos, con partículas moviéndose y recorrido paso a paso. */
function PlantaCompleta({ onDetalle }: { onDetalle: () => void }) {
  const { etapas, activosPlanta: activos, sistemasDe, puedeVerEtapa } = useCatalogo()
  const navigate = useNavigate()
  const [paso, setPaso] = useState<number | null>(null)
  const [ajustar, setAjustar] = useState(true)
  // en movimiento desde que se entra (se puede pausar con el botón)
  const [animar, setAnimar] = useState(true)

  const porCodigo = useMemo(() => new Map(etapas.map((e) => [e.codigo, e])), [etapas])

  /** Por cada sistema: cuántas máquinas tiene y el peor estado entre ellas. */
  const resumenSistema = useMemo(() => {
    const m = new Map<number, { n: number; peor: EstadoActivo; bien: number; revisar: number; parada: number }>()
    const rango: Record<EstadoActivo, number> = { operativo: 0, observado: 1, fuera_de_servicio: 2 }
    activos.filter((a) => a.clasificacion === 'equipo').forEach((a) => {
      const r = m.get(a.sistema_id) ?? { n: 0, peor: 'operativo' as EstadoActivo, bien: 0, revisar: 0, parada: 0 }
      r.n++
      if (rango[a.estado] > rango[r.peor]) r.peor = a.estado
      if (a.estado === 'operativo') r.bien++
      else if (a.estado === 'observado') r.revisar++
      else r.parada++
      m.set(a.sistema_id, r)
    })
    return m
  }, [activos])

  const codigoActivo = paso != null ? ORDEN_TOUR[paso] : null
  const etapaActiva = codigoActivo ? porCodigo.get(codigoActivo) : undefined

  function abrir(e: Etapa, parte?: string) {
    if (puedeVerEtapa(e)) navigate(`/area/${e.codigo}${parte ? `?parte=${parte}` : ''}`)
  }

  return (
    <>
      <div className="titulo-accion barra-flujo">
        <button type="button" className="aviso-detalle" onClick={onDetalle}>
          <Icono nombre="engranaje" tam={20} />
          <span><b>¿Qué hace cada máquina de Descarga y Recepción?</b> Míralo en el detalle animado, paso a paso.</span>
          <Icono nombre="flecha" tam={18} />
        </button>
        <div className="botones-diagrama">
          <BotonesFlujo animar={animar} setAnimar={setAnimar} ajustar={ajustar} setAjustar={setAjustar} guiado={paso != null} setGuiado={(g) => setPaso(g ? 0 : null)} />
        </div>
      </div>

      <ul className="leyenda-flujo">
        {(Object.keys(TRAZO) as Tipo[]).map((t) => (
          <li key={t}>
            <svg width="38" height="10" aria-hidden="true">
              <line x1="0" y1="5" x2="38" y2="5" stroke={TRAZO[t].color} strokeWidth={TRAZO[t].ancho - 1} strokeDasharray={TRAZO[t].guion} />
            </svg>
            {TRAZO[t].nombre}
          </li>
        ))}
        <li className="leyenda-estado"><i className="v" /><i className="a" /><i className="r" /> Puntos y barra = estado de las máquinas</li>
      </ul>

      {etapaActiva && paso != null && (
        <TarjetaTour
          etapa={etapaActiva}
          paso={paso}
          total={ORDEN_TOUR.length}
          puedeAbrir={puedeVerEtapa(etapaActiva)}
          onAbrir={() => abrir(etapaActiva)}
          onPaso={(n) => setPaso(n)}
          onTerminar={() => setPaso(null)}
        />
      )}

      <div className={`flujo-lienzo ${ajustar ? 'ajustado' : 'grande'}`}>
        <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className={`flujo-svg ${paso != null ? 'guiado' : ''} ${animar ? 'animando' : ''}`} role="group" aria-label="Flujograma completo de la planta de harina y aceite de pescado">
          <defs>
            {(Object.keys(TRAZO) as Tipo[]).map((t) => (
              <marker key={t} id={`punta-${t}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill={TRAZO[t].color} />
              </marker>
            ))}
            <clipPath id="recorte-img"><rect width={W} height={IMG + 16} rx="18" /></clipPath>
          </defs>

          {CARRILES.map((c) => (
            <rect key={c.clase} x="10" y={c.y} width={ANCHO - 20} height={c.h} rx="22" className={`carril ${c.clase}`} />
          ))}

          {FLECHAS.map((f) => (
            <g key={f.d} className="flecha">
              <path d={f.d} fill="none" stroke={TRAZO[f.tipo].color} strokeWidth={TRAZO[f.tipo].ancho} strokeDasharray={TRAZO[f.tipo].guion} strokeLinejoin="round" markerEnd={`url(#punta-${f.tipo})`} />
              {f.tipo !== 'vapor' && <path d={f.d} className={`flujo-mov m-${f.tipo}`} />}
              {f.texto && (
                <text x={f.tx} y={f.ty} textAnchor={f.ancla ?? 'start'} className={`flecha-texto t-${f.tipo}`}>
                  {f.texto.split('\n').map((linea, n) => <tspan key={linea} x={f.tx} dy={n ? 22 : 0}>{linea}</tspan>)}
                </text>
              )}
            </g>
          ))}
          {animar && FLECHAS.map((f) => <Particulas key={`p-${f.d}`} d={f.d} tipo={f.tipo} />)}

          {CARRILES.map((c) => (
            <g key={c.clase} className="carril-etiqueta">
              <rect x="26" y={c.y + 12} width={c.titulo.length * 12.4 + 34} height="40" rx="20" className={`pill ${c.clase}`} />
              <text x="44" y={c.y + 39} className="carril-titulo">{c.titulo}</text>
            </g>
          ))}
          <text x={cx('CALDE')} y={aba('CALDE') + 34} textAnchor="middle" className="flecha-texto t-vapor">Los calderos dan vapor (líneas rojas)</text>
          <SeccionCHD />

          {TANQUES.map((t) => <TanquesAceite key={t.sub} {...t} />)}

          <RumaSacos {...RUMA} />

          {Object.entries(POS).map(([cod, { x, y }]) => {
            const e = porCodigo.get(cod)
            return e ? (
              <NodoEtapa
                key={cod}
                e={e}
                x={x}
                y={y}
                sis={sistemasDe(e.id)}
                resumenSistema={resumenSistema}
                activo={codigoActivo === cod}
                indice={ORDEN_TOUR.indexOf(cod)}
                permitido={puedeVerEtapa(e)}
                abrir={abrir}
              />
            ) : null
          })}
        </svg>
      </div>
    </>
  )
}

function TarjetaTour({
  etapa, paso, total, puedeAbrir, onAbrir, onPaso, onTerminar,
}: {
  etapa: Etapa; paso: number; total: number; puedeAbrir: boolean
  onAbrir: () => void; onPaso: (n: number) => void; onTerminar: () => void
}) {
  return (
    <section className="panel tour" aria-live="polite">
      <div className="tour-cuerpo">
        <div className="tour-img"><IlustracionSuelta codigo={etapa.codigo} ancho={260} /></div>
        <div>
          <span className="familia">Paso {paso + 1} de {total}</span>
          <h2>{etapa.nombre}</h2>
          <p className="grande-txt">{etapa.explicacion}</p>
          <EntraSale etapa={etapa} />
        </div>
      </div>
      <div className="modal-acciones">
        <button type="button" className="btn ghost" disabled={paso === 0} onClick={() => onPaso(paso - 1)}>Anterior</button>
        {puedeAbrir ? (
          <button type="button" className="btn ghost" onClick={onAbrir}>Ver sus máquinas</button>
        ) : etapa.estado !== 'activo' ? (
          <span className="badge dev">Esta etapa está en desarrollo</span>
        ) : null}
        {paso < total - 1 ? (
          <button type="button" className="btn grande" onClick={() => onPaso(paso + 1)}>Siguiente</button>
        ) : (
          <button type="button" className="btn grande" onClick={onTerminar}>Terminar</button>
        )}
      </div>
    </section>
  )
}

function recortar(t: string, n: number) {
  return t.length > n ? `${t.slice(0, n - 1)}…` : t
}

/** Nombre corto de la etapa en hasta 2 líneas. */
function partir(nombre: string): string[] {
  const corto: Record<string, string> = {
    'Descarga de materia prima': 'Descarga',
    'Recepción, pesaje y almacenamiento': 'Recepción y pesaje',
    'Prestrainer y prensado': 'Prensado',
    'Separación y obtención de aceite': 'Separación de aceite',
    // las dos estaciones de aceite tienen el mismo nombre: una es de producción y la otra del PAMA
    'Separación y obtención de aceite (Producción)': 'Sep. de aceite Producción',
    'Separación y obtención de aceite (PAMA)': 'Sep. de aceite PAMA',
    'Planta evaporadora': 'Evaporadora',
    'Enfriado, purificado y molienda': 'Enfriado y molienda',
    'Antioxidante y ensaque': 'Ensaque',
    'Tratamiento de efluentes (PAMA)': 'Tratamiento PAMA',
  }
  const n = corto[nombre] ?? nombre
  if (n.length <= 14) return [n]
  const palabras = n.split(' ')
  let a = ''
  while (palabras.length && (a + ' ' + palabras[0]).trim().length <= 14) a = (a + ' ' + palabras.shift()).trim()
  return [a, palabras.join(' ')]
}

type Resumen = { n: number; peor: EstadoActivo; bien: number; revisar: number; parada: number }

function BotonesFlujo({ animar, setAnimar, ajustar, setAjustar, guiado, setGuiado }: {
  animar: boolean; setAnimar: (v: boolean) => void; ajustar: boolean; setAjustar: (v: boolean) => void; guiado: boolean; setGuiado: (v: boolean) => void
}) {
  return (
    <>
      <button type="button" className="btn ghost" onClick={() => setAnimar(!animar)} aria-pressed={animar}>
        <Icono nombre={animar ? 'pausa' : 'play'} tam={18} /> {animar ? 'Pausar movimiento' : 'Ver en movimiento'}
      </button>
      <button type="button" className="btn ghost" onClick={() => setAjustar(!ajustar)}>
        <Icono nombre="lupa" tam={18} /> {ajustar ? 'Ver más grande' : 'Ajustar a la pantalla'}
      </button>
      {guiado ? (
        <button type="button" className="btn grande ghost" onClick={() => setGuiado(false)}>Ver todo el flujo</button>
      ) : (
        <button type="button" className="btn grande" onClick={() => setGuiado(true)}>
          <Icono nombre="flecha" tam={20} /> Recorrer paso a paso
        </button>
      )}
    </>
  )
}

/** Una etapa del flujograma: ilustración, nombre, grupos de máquinas con su estado y barra. */
function NodoEtapa({ e, x, y, sis, resumenSistema, activo, indice, permitido, abrir }: {
  e: Etapa; x: number; y: number; sis: Sistema[]; resumenSistema: Map<number, Resumen>
  activo: boolean; indice: number; permitido: boolean; abrir: (e: Etapa, parte?: string) => void
}) {
  const cod = e.codigo
  const tot = sis.reduce(
    (t, s) => {
      const r = resumenSistema.get(s.id)
      return r ? { n: t.n + r.n, bien: t.bien + r.bien, revisar: t.revisar + r.revisar, parada: t.parada + r.parada } : t
    },
    { n: 0, bien: 0, revisar: 0, parada: 0 },
  )
  const anchoBarra = W - 32
  const seg = (n: number) => (tot.n ? (n / tot.n) * anchoBarra : 0)
  const filas = sis.slice(0, 8)
  return (
    <g
      className={`nodo-etapa ${activo ? 'activo' : ''} ${permitido ? '' : 'bloqueado'}`}
      transform={`translate(${x},${y})`}
    >
      <g className="nodo-int" style={{ animationDelay: `${indice * 0.07}s` }}>
      <title>{e.explicacion ?? e.nombre}</title>
      <rect width={W} height={H} rx="18" className="caja" />
      <g clipPath="url(#recorte-img)" className="nodo-img" onClick={() => abrir(e)}>
        <rect width={W} height={IMG + 16} className={`img-fondo f-${cod}`} />
        <g transform="translate(5,10)"><Ilustracion codigo={cod} /></g>
      </g>
      {e.estado !== 'activo' && (
        <g transform={`translate(${W - 128}, 12)`} className="sello-dev">
          <rect width="116" height="26" rx="13" />
          <text x="58" y="18">En desarrollo</text>
        </g>
      )}
      {e.estado === 'activo' && <circle cx="26" cy="26" r="17" className="num-pulso" />}
      <circle cx="26" cy="26" r="17" className="num-fondo" />
      <text x="26" y="32" className="num">{e.orden}</text>
      <g
        className="nodo-titulo"
        onClick={() => abrir(e)}
        onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && abrir(e)}
        tabIndex={permitido ? 0 : -1}
        role="link"
        aria-label={`Paso ${e.orden}: ${e.nombre}. ${tot.n} máquinas`}
      >
        <svg x="14" y={IMG + 26} width="26" height="26" viewBox="0 0 24 24" className="ico"><Icono nombre={ICONO_ETAPA[cod] ?? 'pieza'} tam={24} /></svg>
        {partir(e.nombre).map((l, i) => (
          <text key={l} x="46" y={IMG + 46 + i * 22} className="nombre">{l}</text>
        ))}
      </g>
      <line x1="14" x2={W - 14} y1={IMG + 84} y2={IMG + 84} className="separador" />
      {filas.map((s, i) => {
        const r = resumenSistema.get(s.id)
        return (
          <g
            key={s.id}
            className="fila-sistema"
            transform={`translate(14, ${IMG + 104 + i * 21})`}
            onClick={() => abrir(e, s.codigo)}
          >
            <title>{s.explicacion ?? s.nombre}</title>
            <rect x="-4" y="-14" width={W - 20} height="20" rx="5" className="fila-fondo" />
            <circle cx="5" cy="-4" r="5" fill={r ? COLOR_ESTADO[r.peor] : '#c9d3dc'} />
            <text x="16" y="1" className="sis-nombre">{recortar(s.nombre, 23)}</text>
            <text x={W - 24} y="1" textAnchor="end" className="sis-num">{r ? `×${r.n}` : '—'}</text>
          </g>
        )
      })}
      <g transform={`translate(16, ${H - 34})`}>
        <rect width={anchoBarra} height="9" rx="4.5" className="barra-fondo" />
        <rect width={seg(tot.bien)} height="9" rx="4.5" className="b-verde" />
        <rect x={seg(tot.bien)} width={seg(tot.revisar)} height="9" className="b-ambar" />
        <rect x={seg(tot.bien) + seg(tot.revisar)} width={seg(tot.parada)} height="9" className="b-rojo" />
      </g>
      <text x={W / 2} y={H - 10} className="cuenta">
        {tot.n} máquinas{tot.parada ? ` · ${tot.parada} inoperativas` : tot.revisar ? ` · ${tot.revisar} por revisar` : ' · todas bien'}
      </text>
      </g>
    </g>
  )
}

/**
 * Dibujo de tres tanques (TK) amarillos de almacenamiento de aceite.
 * La flecha llega a la izquierda, a la altura yEntrada; el nombre va debajo de los tanques.
 */
function TanquesAceite({ x, yEntrada, sub }: { x: number; yEntrada: number; sub: string }) {
  const y = yEntrada - 70
  return (
    <g className="tanques-aceite" transform={`translate(${x},${y})`}>
      <title>{`TK de almacenamiento: ${sub}`}</title>
      {/* tubería de entrada y la que une los tanques */}
      <rect x="0" y="64" width="14" height="12" className="tk-tubo" />
      <rect x="40" y="92" width="150" height="8" rx="4" className="tk-tubo" />
      {[0, 1, 2].map((i) => {
        const tx = 14 + i * 68
        return (
          <g key={i}>
            <rect x={tx + 8} y="100" width="6" height="8" className="tk-pata" />
            <rect x={tx + 44} y="100" width="6" height="8" className="tk-pata" />
            <rect x={tx} y="20" width="58" height="82" rx="7" className="tk-cuerpo" />
            <ellipse cx={tx + 29} cy="20" rx="29" ry="10" className="tk-techo" />
            <line x1={tx} x2={tx + 58} y1="48" y2="48" className="tk-anillo" />
            <line x1={tx} x2={tx + 58} y1="76" y2="76" className="tk-anillo" />
            <rect x={tx + 9} y="28" width="7" height="66" rx="3.5" className="tk-brillo" />
            {/* visor de nivel */}
            <rect x={tx + 38} y="32" width="9" height="58" rx="4.5" className="tk-visor" />
            <rect x={tx + 39.5} y="54" width="6" height="34" rx="3" className="tk-nivel" style={{ animationDelay: `${-i * 0.9}s` }} />
          </g>
        )
      })}
      <rect x="0" y="107" width="222" height="8" rx="4" className="tk-base" />
      <text x="111" y="142" textAnchor="middle" className="prod-texto">TK de almacenamiento</text>
      <text x="111" y="166" textAnchor="middle" className="prod-sub">{sub}</text>
    </g>
  )
}

/**
 * Sacos de harina de 50 kg almacenados en ruma (apilados en pirámide sobre una parihuela).
 * La flecha de Ensaque llega por arriba, al centro (cx, yArriba); el nombre va debajo.
 */
function RumaSacos({ cx: centro, yArriba }: { cx: number; yArriba: number }) {
  const SW = 52 // ancho de un saco (con su separación)
  const SH = 26 // alto de un saco
  const filas = [5, 4, 3, 2] // de abajo hacia arriba
  return (
    <g className="ruma-sacos" transform={`translate(${centro},${yArriba})`}>
      <title>Sacos de harina almacenados en ruma, listos para vender</title>
      {filas.map((n, f) => {
        const y = (filas.length - 1 - f) * SH + 4
        return Array.from({ length: n }, (_, i) => {
          const x = -(n * SW) / 2 + i * SW + 1
          const conEtiqueta = (f + i) % 2 === 0
          return (
            <g key={`${f}-${i}`} className={f === filas.length - 1 && i === 1 ? 'saco-ultimo' : undefined}>
              <rect x={x} y={y} width={SW - 2} height={SH - 1} rx="10" className="saco-cuerpo" />
              <path d={`M${x + 8},${y + 3} v${SH - 7} M${x + SW - 10},${y + 3} v${SH - 7}`} className="saco-costura" />
              {conEtiqueta && <text x={x + (SW - 2) / 2} y={y + 17} textAnchor="middle" className="saco-kg">50 kg</text>}
            </g>
          )
        })
      })}
      {/* parihuela */}
      <rect x={-136} y={filas.length * SH + 4} width="272" height="8" rx="2" className="parihuela" />
      {[-128, -66, -4, 58, 118].map((px) => <rect key={px} x={px} y={filas.length * SH + 12} width="10" height="7" className="parihuela" />)}
      <text x="0" y={filas.length * SH + 46} textAnchor="middle" className="prod-texto">Sacos de harina en ruma</text>
      <text x="0" y={filas.length * SH + 70} textAnchor="middle" className="prod-sub">almacenados, listos para vender</text>
    </g>
  )
}

/** Separación entre Consumo Humano Indirecto (harina y aceite) y Directo (congelado / conservas). */
function SeccionCHD() {
  const y = 1790
  return (
    <g className="seccion-chd">
      <rect x="60" y={y} width="1560" height="170" rx="18" className="chd-caja" />
      <text x="90" y={y + 44} className="chd-titulo">Pescado para Consumo Humano Directo (CHD): congelado o conservas</text>
      <text x="90" y={y + 82} className="chd-txt">Tiene su propia línea y no pasa por la planta de harina. Se separa del Consumo Humano Indirecto (CHI),</text>
      <text x="90" y={y + 110} className="chd-txt">que son los caminos 1 y 2 de arriba: harina y aceite de pescado.</text>
      <rect x="90" y={y + 126} width="370" height="30" rx="15" className="chd-pill" />
      <text x="275" y={y + 147} textAnchor="middle" className="chd-pill-txt">Zonas y equipos por confirmar con Exalmar</text>
      <rect x="1680" y={y} width="780" height="170" rx="18" className="chi-caja" />
      <text x="1710" y={y + 44} className="chd-titulo">¿CHI o CHD?</text>
      <text x="1710" y={y + 82} className="chd-txt"><tspan className="chd-neg">CHI</tspan> · Consumo Humano Indirecto: harina y aceite</text>
      <text x="1710" y={y + 110} className="chd-txt">(alimento para peces y animales, y suplementos).</text>
      <text x="1710" y={y + 144} className="chd-txt"><tspan className="chd-neg">CHD</tspan> · Consumo Humano Directo: va a la mesa.</text>
    </g>
  )
}
