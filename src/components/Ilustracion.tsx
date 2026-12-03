/*
 * Ilustraciones planas, dibujadas a mano en SVG, para cada etapa del flujograma.
 * Todas ocupan un lienzo de 230 × 96 y usan la misma paleta para verse como un solo set.
 */
const C = {
  mar: '#bfe3f3', marOscuro: '#7cc4e4', navy: '#123a5c', azul: '#1d5280', teal: '#1f9aa1',
  tealClaro: '#9fd8da', gris: '#c9d3dc', grisOsc: '#8a99a8', acero: '#dfe6ec', naranja: '#f2a13a',
  rojo: '#e2553f', amarillo: '#f6c84c', harina: '#e9d3a6', aceite: '#c98a12', blanco: '#ffffff', verde: '#4bb07a',
}

function Pez({ x, y, s = 1, color = C.grisOsc, clase, retraso = 0 }: { x: number; y: number; s?: number; color?: string; clase?: string; retraso?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <g className={clase} style={retraso ? { animationDelay: `${retraso}s` } : undefined}>
        <ellipse cx="0" cy="0" rx="9" ry="4" fill={color} />
        <path d="M8,0 L14,-4 L14,4 Z" fill={color} />
        <circle cx="-5" cy="-1" r="1" fill={C.blanco} />
      </g>
    </g>
  )
}

function Vapor({ x, y }: { x: number; y: number }) {
  return (
    <g fill="none" stroke={C.grisOsc} strokeWidth="2.5" strokeLinecap="round" opacity=".7">
      <path d={`M${x},${y} c-6,-6 6,-10 0,-16`} className="il-vapor" />
      <path d={`M${x + 12},${y} c-6,-6 6,-10 0,-16`} className="il-vapor" style={{ animationDelay: '-.7s' }} />
      <path d={`M${x + 24},${y} c-6,-6 6,-10 0,-16`} className="il-vapor" style={{ animationDelay: '-1.4s' }} />
    </g>
  )
}

const DIBUJOS: Record<string, () => JSX.Element> = {
  DESCA: () => (
    <>
      <rect x="0" y="58" width="230" height="38" fill={C.mar} />
      <path d="M0,60 q12,-6 24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0" fill="none" stroke={C.marOscuro} strokeWidth="3" className="il-ola" />
      {/* barco */}
      <g className="il-flota">
        <path d="M18,50 H98 L88,68 H28 Z" fill={C.azul} />
        <rect x="48" y="30" width="26" height="20" rx="3" fill={C.blanco} stroke={C.azul} strokeWidth="2" />
        <rect x="53" y="35" width="6" height="6" fill={C.mar} />
        <rect x="63" y="35" width="6" height="6" fill={C.mar} />
        <line x1="80" y1="50" x2="80" y2="18" stroke={C.navy} strokeWidth="3" />
      </g>
      {/* chata y manguera */}
      <rect x="140" y="48" width="50" height="14" rx="3" fill={C.grisOsc} />
      <rect x="150" y="34" width="22" height="14" rx="2" fill={C.naranja} />
      <path d="M92,52 C115,30 125,30 150,44" fill="none" stroke={C.navy} strokeWidth="5" strokeLinecap="round" />
      <path d="M92,52 C115,30 125,30 150,44" fill="none" stroke={C.mar} strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" className="il-chorro" />
      <path d="M190,56 C205,70 215,72 230,70" fill="none" stroke={C.navy} strokeWidth="5" />
      <path d="M190,56 C205,70 215,72 230,70" fill="none" stroke={C.mar} strokeWidth="2" strokeDasharray="3 7" className="il-chorro" />
      <Pez x={40} y={82} s={0.9} clase="il-nada" />
      <Pez x={110} y={86} s={0.8} clase="il-nada" retraso={-2} />
      <Pez x={200} y={84} s={0.7} clase="il-nada" retraso={-4} />
    </>
  ),
  RECEP: () => (
    <>
      {/* desaguador (colador) */}
      <path d="M14,30 H74 L64,58 H24 Z" fill={C.acero} stroke={C.grisOsc} strokeWidth="2" />
      {[30, 40, 50, 58].map((x) => <circle key={x} cx={x} cy="44" r="2.2" fill={C.marOscuro} />)}
      <path d="M44,58 v12" stroke={C.marOscuro} strokeWidth="3" strokeDasharray="3 3" className="il-goteo" />
      {/* balanza / tolva */}
      <path d="M92,22 H150 L132,52 H110 Z" fill={C.teal} />
      <rect x="104" y="52" width="34" height="10" rx="2" fill={C.navy} />
      <rect x="100" y="64" width="42" height="18" rx="4" fill={C.blanco} stroke={C.navy} strokeWidth="2" />
      <text x="121" y="77" textAnchor="middle" fontSize="10" fontWeight="800" fill={C.navy} className="il-parpadeo">kg</text>
      {/* poza */}
      <path d="M164,46 H222 V80 a6,6 0 0 1 -6,6 H170 a6,6 0 0 1 -6,-6 Z" fill={C.gris} />
      <rect x="168" y="54" width="50" height="28" rx="3" fill={C.mar} />
      <Pez x={182} y={66} s={0.7} clase="il-nada-corto" /><Pez x={204} y={72} s={0.7} clase="il-nada-corto" retraso={-1.5} /><Pez x={190} y={77} s={0.6} clase="il-nada-corto" retraso={-3} />
      <Pez x={116} y={6} s={0.7} clase="il-cae" /><Pez x={130} y={6} s={0.6} clase="il-cae" retraso={-0.9} />
    </>
  ),
  COCCI: () => (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${18 + i * 68},30)`}>
          <rect x="0" y="0" width="58" height="34" rx="17" fill={C.acero} stroke={C.grisOsc} strokeWidth="2" />
          <path d="M8,17 H50" stroke={C.naranja} strokeWidth="3" strokeDasharray="6 4" className="il-guion" />
          <rect x="6" y="34" width="6" height="16" fill={C.grisOsc} />
          <rect x="46" y="34" width="6" height="16" fill={C.grisOsc} />
          <Vapor x={18} y={-2} />
        </g>
      ))}
      <rect x="0" y="82" width="230" height="14" fill={C.gris} />
    </>
  ),
  PRENS: () => (
    <>
      {/* prensa: tornillo dentro de un tubo */}
      <rect x="20" y="22" width="150" height="40" rx="8" fill={C.acero} stroke={C.grisOsc} strokeWidth="2" />
      <clipPath id="il-prensa"><rect x="22" y="24" width="146" height="36" rx="7" /></clipPath>
      <g clipPath="url(#il-prensa)">
        <path d="M6,42 l12,-14 l12,28 l12,-28 l12,28 l12,-28 l12,28 l12,-28 l12,28 l12,-28 l12,28 l12,-28 l12,28 l12,-14" fill="none" stroke={C.azul} strokeWidth="3" className="il-tornillo" />
      </g>
      <rect x="170" y="30" width="22" height="24" rx="3" fill={C.navy} />
      {/* torta y gotas */}
      <rect x="196" y="36" width="28" height="14" rx="4" fill={C.harina} stroke={C.aceite} strokeWidth="1.5" className="il-sale" />
      {[50, 80, 110, 140].map((x, i) => (
        <path key={x} d={`M${x},66 q-5,9 0,12 q5,-3 0,-12 Z`} fill={C.amarillo} className="il-gota" style={{ animationDelay: `${-i * 0.35}s` }} />
      ))}
      <rect x="20" y="84" width="150" height="8" rx="4" fill={C.amarillo} opacity=".6" />
    </>
  ),
  ACEIT: () => (
    <>
      {/* centrífugas */}
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${24 + i * 72},14)`}>
          <path d="M0,10 H50 L36,56 H14 Z" fill={C.acero} stroke={C.grisOsc} strokeWidth="2" />
          <ellipse cx="25" cy="10" rx="25" ry="7" fill={C.gris} stroke={C.grisOsc} strokeWidth="2" />
          <g className="il-centrifuga">
            <path d="M14,28 a11,6 0 1 0 22,0" fill="none" stroke={C.teal} strokeWidth="2.5" />
            <path d="M33,23 l4,5 l-6,1" fill="none" stroke={C.teal} strokeWidth="2.5" />
          </g>
          <rect x="18" y="56" width="14" height="14" fill={C.grisOsc} />
        </g>
      ))}
      {/* gota de aceite grande */}
      <g className="il-latido">
        <path d="M190,14 C190,14 214,44 214,58 a24,24 0 0 1 -48,0 C166,44 190,14 190,14 Z" fill={C.aceite} />
        <ellipse cx="182" cy="56" rx="6" ry="9" fill={C.amarillo} opacity=".7" />
      </g>
      <rect x="0" y="86" width="230" height="10" fill={C.gris} />
    </>
  ),
  EVAPO: () => (
    <>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${16 + i * 52},${22 - (i % 2) * 6})`}>
          <rect x="0" y="0" width="38" height="58" rx="10" fill={C.acero} stroke={C.grisOsc} strokeWidth="2" />
          <rect x="6" y={30 - i * 4} width="26" height={22 + i * 4} rx="5" fill={C.amarillo} opacity={0.35 + i * 0.18} className="il-nivel" style={{ animationDelay: `${-i * 0.6}s` }} />
          <Vapor x={8} y={-3} />
        </g>
      ))}
      <rect x="0" y="86" width="230" height="10" fill={C.gris} />
    </>
  ),
  SECAD: () => (
    <>
      {/* tambor secador */}
      <g transform="rotate(-6 100 48)">
        <rect x="18" y="24" width="160" height="46" rx="23" fill={C.acero} stroke={C.grisOsc} strokeWidth="2" />
        <clipPath id="il-tambor"><rect x="19" y="25" width="158" height="44" rx="22" /></clipPath>
        <g clipPath="url(#il-tambor)">
          <g className="il-aros">
            {[20, 50, 80, 110, 140, 170].map((x) => <line key={x} x1={x} y1="26" x2={x} y2="68" stroke={C.grisOsc} strokeWidth="2" />)}
          </g>
        </g>
        <rect x="40" y="56" width="120" height="10" rx="5" fill={C.harina} />
      </g>
      <path d="M90,80 l-10,12 h40 l-10,-12" fill={C.navy} />
      {/* sol / calor */}
      <circle cx="205" cy="26" r="13" fill={C.naranja} />
      <g className="il-sol">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line key={a} x1="205" y1="5" x2="205" y2="10" stroke={C.naranja} strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 205 26)`} />
        ))}
      </g>
      <path d="M196,58 q4,-8 0,-14 M206,62 q4,-8 0,-14 M216,58 q4,-8 0,-14" fill="none" stroke={C.rojo} strokeWidth="2.5" strokeLinecap="round" className="il-calor" />
    </>
  ),
  MOLIE: () => (
    <>
      {/* molino de martillos: rueda dentada */}
      <g transform="translate(70,46)">
        <circle r="30" fill={C.acero} stroke={C.grisOsc} strokeWidth="2" />
        <g className="il-giro">
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <rect key={a} x="-4" y="-27" width="8" height="18" rx="2" fill={C.azul} transform={`rotate(${a})`} />
          ))}
        </g>
        <circle r="7" fill={C.navy} />
      </g>
      {/* montón de harina fina */}
      <path d="M120,88 Q160,34 200,88 Z" fill={C.harina} />
      {[[150, 52], [165, 44], [178, 56], [140, 64]].map(([x, y], i) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill={C.harina} className="il-polvo" style={{ animationDelay: `${-i * 0.5}s` }} />)}
      <path d="M100,46 H128" stroke={C.harina} strokeWidth="6" strokeLinecap="round" strokeDasharray="5 4" className="il-guion" />
      <rect x="0" y="88" width="230" height="8" fill={C.gris} />
    </>
  ),
  ENSAQ: () => (
    <>
      {/* pila de sacos */}
      {[[40, 56], [92, 56], [144, 56], [66, 24], [118, 24]].map(([x, y], i) => (
        <g key={`${x}${y}`} transform={`translate(${x},${y})`}>
          <g className={i > 2 ? 'il-saco' : undefined} style={i === 4 ? { animationDelay: '-1.5s' } : undefined}>
          <path d="M4,2 H46 Q52,16 46,30 H4 Q-2,16 4,2 Z" fill={C.harina} stroke={C.aceite} strokeWidth="1.8" />
          <path d="M8,2 V0 M42,2 V0" stroke={C.aceite} strokeWidth="3" />
          <text x="25" y="21" textAnchor="middle" fontSize="9" fontWeight="800" fill={C.aceite}>50 kg</text>
          </g>
        </g>
      ))}
      <rect x="196" y="40" width="28" height="44" rx="4" fill={C.teal} />
      <rect x="200" y="46" width="20" height="10" rx="2" fill={C.blanco} className="il-parpadeo" />
      <rect x="0" y="88" width="230" height="8" fill={C.gris} />
    </>
  ),
  CALDE: () => (
    <>
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${24 + i * 96},16)`}>
          <rect x="0" y="10" width="76" height="52" rx="12" fill={C.rojo} opacity=".85" />
          <rect x="10" y="20" width="56" height="10" rx="3" fill={C.blanco} opacity=".6" />
          <path d="M38,64 c-10,-8 -4,-18 0,-24 c4,6 10,16 0,24 Z" fill={C.amarillo} className="il-llama" style={{ animationDelay: `${-i * 0.2}s` }} />
          <rect x="54" y="-6" width="10" height="16" fill={C.grisOsc} />
          <Vapor x={50} y={-8} />
        </g>
      ))}
      <rect x="0" y="86" width="230" height="10" fill={C.gris} />
    </>
  ),
  PAMA: () => (
    <>
      {/* tanque de tratamiento con burbujas */}
      <rect x="16" y="22" width="110" height="56" rx="10" fill={C.acero} stroke={C.grisOsc} strokeWidth="2" />
      <rect x="22" y="30" width="98" height="12" rx="4" fill={C.aceite} opacity=".55" />
      <rect x="22" y="42" width="98" height="30" rx="4" fill={C.mar} />
      {[[40, 66], [58, 62], [76, 68], [94, 64], [108, 68]].map(([x, y], i) => <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill={C.blanco} className="il-burbuja" style={{ animationDelay: `${-i * 0.45}s` }} />)}
      {/* agua limpia al mar con hoja */}
      <path d="M126,56 H160" stroke={C.marOscuro} strokeWidth="5" />
      <path d="M126,56 H160" stroke={C.blanco} strokeWidth="2" strokeDasharray="3 6" className="il-chorro" />
      <path d="M150,96 V80 q20,-12 40,0 t40,0 V96 Z" fill={C.mar} />
      <g className="il-hoja">
        <path d="M186,18 C206,18 218,32 214,52 C194,52 182,38 186,18 Z" fill={C.verde} />
        <path d="M190,24 L212,48" stroke={C.blanco} strokeWidth="2" />
      </g>
    </>
  ),
}

// La estación de aceite PAMA usa el mismo dibujo que la de producción (son el mismo tipo de estación)
DIBUJOS.ACPAM = DIBUJOS.ACEIT

export default function Ilustracion({ codigo }: { codigo: string }) {
  const Dibujo = DIBUJOS[codigo]
  return Dibujo ? <Dibujo /> : null
}

export function IlustracionSuelta({ codigo, ancho = 230 }: { codigo: string; ancho?: number }) {
  return (
    <svg viewBox="0 0 230 96" width={ancho} height={(ancho * 96) / 230} aria-hidden="true">
      <Ilustracion codigo={codigo} />
    </svg>
  )
}
