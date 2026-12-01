import type { TipoAnimacion } from '../lib/mantenimiento'

/*
 * Dibujos animados hechos con código (SVG + CSS) para explicar cómo se mueve cada máquina.
 * Las animaciones se detienen solas si el usuario pidió "reducir movimiento" en su equipo.
 */

const PEZ = 'M0,0 q6,-4 12,0 q-6,4 -12,0 z M12,0 l4,-3 v6 z'

/** Pececitos que recorren un camino (CSS offset-path definido en la clase). */
function Peces({ n, clase }: { n: number; clase: string }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={PEZ} className={`pez ${clase}`} style={{ animationDelay: `${(-i * 2.4) / n}s` }} />
      ))}
    </>
  )
}

function Gotas({ xs, y, clase = 'gota-cae' }: { xs: number[]; y: number; clase?: string }) {
  return (
    <>
      {xs.map((x, i) => (
        <circle key={i} cx={x} cy={y} r="2.6" className={`gota-a ${clase}`} style={{ animationDelay: `${i * 0.27}s` }} />
      ))}
    </>
  )
}

export default function Animacion({ tipo, titulo }: { tipo: TipoAnimacion; titulo?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={`anim anim-${tipo}`} role="img" aria-label={titulo ?? `Animación: ${tipo}`}>
      {DIBUJOS[tipo] ?? DIBUJOS.generico}
    </svg>
  )
}

const DIBUJOS: Record<TipoAnimacion, JSX.Element> = {
  rotativo: (
    <>
      <rect x="10" y="98" width="180" height="8" rx="3" className="piso" />
      <g className="giro-lento" style={{ transformOrigin: '100px 55px' }}>
        <circle cx="100" cy="55" r="38" className="malla-fondo" />
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1="100" y1="17" x2="100" y2="93" className="malla-linea" transform={`rotate(${i * 15} 100 55)`} />
        ))}
        <path d="M100,55 m-30,0 a30,30 0 0,1 60,0" className="alabe" />
        <path d="M100,55 m30,0 a30,30 0 0,1 -60,0" className="alabe" />
      </g>
      <circle cx="100" cy="55" r="38" className="borde-metal" />
      <circle cx="70" cy="98" r="6" className="rueda" />
      <circle cx="130" cy="98" r="6" className="rueda" />
      <line x1="58" y1="10" x2="142" y2="10" className="tubo" />
      <Gotas xs={[66, 84, 102, 120, 138]} y={14} clase="gota-tobera" />
      <Gotas xs={[80, 100, 120]} y={95} />
      <text x="100" y="117" className="anim-txt">el agua cae, el pescado avanza</text>
    </>
  ),
  vibratorio: (
    <>
      <g className="vibra">
        <path d="M20,40 L180,60 L180,68 L20,48 Z" className="malla-plana" />
        {Array.from({ length: 10 }, (_, i) => <line key={i} x1={30 + i * 15} y1={41 + i * 1.9} x2={30 + i * 15} y2={49 + i * 1.9} className="malla-linea" />)}
        <Peces n={4} clase="pez-rampa" />
      </g>
      {[40, 100, 160].map((x) => (
        <path key={x} d={`M${x},${55 + (x - 20) / 8} l-6,6 l12,6 l-12,6 l12,6 l-6,6`} className="resorte" />
      ))}
      <rect x="20" y="96" width="160" height="8" rx="3" className="piso" />
      <Gotas xs={[60, 90, 120, 150]} y={62} />
      <text x="100" y="117" className="anim-txt">vibra y el agua se escurre</text>
    </>
  ),
  malla: (
    <>
      <path d="M15,95 L185,30" className="faja-borde" />
      <path d="M15,95 L185,30" className="faja-mov" />
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i} className="paleta-sube" style={{ animationDelay: `${-i * 0.8}s` }}>
          <rect x="-2" y="-12" width="4" height="12" className="paleta" />
          <path d={PEZ} className="pez-quieto" transform="translate(-14,-5)" />
        </g>
      ))}
      <circle cx="15" cy="95" r="9" className="rueda giro" style={{ transformOrigin: '15px 95px' }} />
      <circle cx="185" cy="30" r="9" className="rueda giro" style={{ transformOrigin: '185px 30px' }} />
      <Gotas xs={[50, 90, 130]} y={88} />
      <text x="100" y="117" className="anim-txt">la malla sube el pescado</text>
    </>
  ),
  tolva: (
    <>
      <path d="M40,20 L160,20 L115,85 L85,85 Z" className="tolva" />
      <rect x="85" y="85" width="30" height="10" className="compuerta" />
      <Peces n={5} clase="pez-cae" />
      <Gotas xs={[95, 105]} y={98} />
      <text x="100" y="117" className="anim-txt">junta y suelta el pescado</text>
    </>
  ),
  balanza: (
    <>
      <path d="M50,15 L150,15 L120,70 L80,70 Z" className="tolva" />
      <rect x="80" y="70" width="40" height="8" className="compuerta abre" />
      <Peces n={4} clase="pez-cae-corto" />
      <rect x="132" y="80" width="62" height="26" rx="5" className="display" />
      <text x="163" y="98" className="display-num">1 800 kg</text>
      <circle cx="188" cy="74" r="3.5" className="led" />
      <text x="100" y="117" className="anim-txt">pesa por tandas y abre</text>
    </>
  ),
  tobogan: (
    <>
      <path d="M10,20 Q90,30 120,70 T190,100" className="canaleta" />
      <Peces n={5} clase="pez-tobogan" />
      <rect x="160" y="96" width="36" height="14" rx="3" className="poza-mini" />
      <text x="80" y="117" className="anim-txt">baja solo por gravedad</text>
    </>
  ),
  poza: (
    <>
      <path d="M15,20 V90 H185 V20" className="poza-borde" />
      <path d="M17,90 L183,70 L183,40 L17,40 Z" className="poza-agua" />
      <path className="ola" d="M17,42 q10,-4 20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0" />
      <clipPath id="recorte-poza"><rect x="17" y="76" width="166" height="18" /></clipPath>
      <rect x="20" y="82" width="160" height="7" rx="3" className="eje" />
      <g clipPath="url(#recorte-poza)">
        <g className="tornillo-gira poza">
          {Array.from({ length: 13 }, (_, i) => <line key={i} x1={6 + i * 15} y1="79" x2={14 + i * 15} y2="92" className="helice" />)}
        </g>
      </g>
      <Gotas xs={[40, 80, 120, 160]} y={95} clase="gota-dren" />
      <text x="100" y="117" className="anim-txt">guarda, drena y el tornillo saca</text>
    </>
  ),
  tornillo: (
    <>
      <rect x="10" y="40" width="180" height="40" rx="8" className="canal" />
      <clipPath id="recorte-tornillo"><rect x="13" y="43" width="174" height="34" rx="6" /></clipPath>
      <rect x="14" y="57" width="172" height="6" rx="3" className="eje" />
      <g clipPath="url(#recorte-tornillo)">
        <g className="tornillo-gira">
          {Array.from({ length: 14 }, (_, i) => <line key={i} x1={0 + i * 14} y1="44" x2={10 + i * 14} y2="76" className="helice" />)}
        </g>
      </g>
      <Peces n={4} clase="pez-tornillo" />
      <line x1="175" y1="36" x2="175" y2="40" className="radio" />
      <rect x="160" y="14" width="30" height="22" rx="4" className="motor" />
      <circle cx="175" cy="25" r="6" className="engranaje giro" style={{ transformOrigin: '175px 25px' }} />
      <text x="100" y="105" className="anim-txt">el tornillo gira y empuja</text>
    </>
  ),
  bomba: (
    <>
      <path d="M20,20 L70,20 L60,50 L30,50 Z" className="tolva" />
      <circle cx="100" cy="70" r="28" className="carcasa" />
      <g className="giro" style={{ transformOrigin: '100px 70px' }}>
        {Array.from({ length: 6 }, (_, i) => <rect key={i} x="98" y="45" width="4" height="22" rx="2" className="paleta" transform={`rotate(${i * 60} 100 70)`} />)}
      </g>
      <path d="M128,70 H170 V20 H195" className="tubo-grueso" />
      <path d="M128,70 H170 V20 H195" className="flujo" />
      <text x="100" y="114" className="anim-txt">impulsa hacia las cocinas</text>
    </>
  ),
  rastra: (
    <>
      <path d="M15,100 L185,25" className="faja-borde" />
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i} className="paleta-sube rapida" style={{ animationDelay: `${-i * 0.6}s` }}>
          <rect x="-3" y="-14" width="6" height="14" className="paleta" />
          <path d={PEZ} className="pez-quieto" transform="translate(-14,-5)" />
        </g>
      ))}
      <text x="100" y="117" className="anim-txt">las paletas arrastran hacia arriba</text>
    </>
  ),
  motor: (
    <>
      <rect x="30" y="40" width="80" height="44" rx="8" className="motor" />
      {[48, 62, 76, 90].map((x) => <line key={x} x1={x} y1="44" x2={x} y2="80" className="aleta" />)}
      <rect x="110" y="56" width="20" height="12" className="eje" />
      <g className="giro" style={{ transformOrigin: '150px 62px' }}>
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x="147" y="38" width="6" height="8" className="diente" transform={`rotate(${i * 45} 150 62)`} />)}
        <circle cx="150" cy="62" r="18" className="engranaje-g" />
        <line x1="150" y1="46" x2="150" y2="78" className="radio" />
      </g>
      <text x="100" y="110" className="anim-txt">gira y transmite la fuerza</text>
    </>
  ),
  compresor: (
    <>
      <rect x="20" y="30" width="70" height="60" rx="10" className="motor" />
      <g className="piston">
        <rect x="40" y="20" width="30" height="14" rx="3" className="eje" />
      </g>
      <path d="M90,60 H150" className="tubo-grueso" />
      <path d="M90,60 H150" className="flujo" />
      <rect x="150" y="30" width="36" height="60" rx="16" className="tanque-c" />
      <text x="100" y="112" className="anim-txt">vacío y aire a presión</text>
    </>
  ),
  tanque: (
    <>
      <rect x="60" y="15" width="80" height="85" rx="20" className="tanque-c" />
      <rect x="64" y="60" width="72" height="36" rx="14" className="nivel sube-baja" />
      <text x="100" y="114" className="anim-txt">se llena y se vacía</text>
    </>
  ),
  manguera: (
    <>
      <path d="M10,95 C60,95 60,30 110,30 S170,60 195,60" className="tubo-grueso" />
      <path d="M10,95 C60,95 60,30 110,30 S170,60 195,60" className="flujo" />
      <text x="100" y="114" className="anim-txt">succiona desde la bodega</text>
    </>
  ),
  tablero: (
    <>
      <rect x="50" y="10" width="100" height="95" rx="6" className="motor" />
      {[0, 1, 2].map((i) => <circle key={i} cx={75 + i * 25} cy="30" r="6" className={`led l${i}`} />)}
      <rect x="65" y="50" width="70" height="30" rx="3" className="display" />
      <path d="M68,70 l10,-8 l10,5 l10,-12 l10,8 l10,-6 l10,4" className="grafico" />
      <text x="100" y="117" className="anim-txt">controla y protege</text>
    </>
  ),
  generico: (
    <>
      <g className="giro" style={{ transformOrigin: '80px 60px' }}>
        <circle cx="80" cy="60" r="26" className="engranaje-g" />
        <line x1="80" y1="36" x2="80" y2="84" className="radio" /><line x1="56" y1="60" x2="104" y2="60" className="radio" />
      </g>
      <g className="giro-inv" style={{ transformOrigin: '128px 60px' }}>
        <circle cx="128" cy="60" r="18" className="engranaje-g" />
        <line x1="128" y1="44" x2="128" y2="76" className="radio" />
      </g>
      <text x="100" y="112" className="anim-txt">transmisión</text>
    </>
  ),
}
