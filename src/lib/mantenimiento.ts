import type { Activo } from './types'

/*
 * Guías de cuidado por tipo de máquina.
 * Base: recorrido por Descarga y Recepción de la Planta Callao (10/11/2026) con el jefe de
 * mantenimiento y los operadores de tolva y pozas, más buenas prácticas generales.
 * Son una guía de partida: la frecuencia exacta y los lubricantes los define Mantenimiento Exalmar.
 */

export type TipoAnimacion =
  | 'rotativo' | 'vibratorio' | 'malla' | 'tolva' | 'balanza' | 'tobogan' | 'poza' | 'tornillo'
  | 'bomba' | 'rastra' | 'motor' | 'compresor' | 'tanque' | 'manguera' | 'tablero' | 'generico'

export interface Falla {
  sintoma: string
  causa: string
  queHacer: string
}

export interface Guia {
  clave: string
  nombre: string
  animacion: TipoAnimacion
  queHace: string
  comoFunciona: string
  partes: string[]
  diario: string[]
  periodico: string[]
  fallas: Falla[]
  dato?: string
}

const SEGURIDAD = [
  'Antes de meter la mano o una herramienta: parar el equipo, bloquearlo en el tablero (candado y tarjeta) y avisar al operador.',
  'Nunca subirse a las estructuras en movimiento; usar las escaleras y barandas.',
  'Usar guantes, lentes y zapatos de seguridad. Con soda cáustica, además, guantes de jebe y careta.',
]
export const REGLAS_SEGURIDAD = SEGURIDAD

const TRANSMISION_CADENA: Falla[] = [
  {
    sintoma: 'Golpeteo metálico contra la guarda (suena "choclón")',
    causa: 'La cadena está destemplada: se estiró por el uso o por un atoro.',
    queHacer: 'Parar y bloquear. Templar la cadena; si está muy larga, quitarle pasos (eslabones) o cambiarla.',
  },
  {
    sintoma: 'Chillido agudo constante',
    causa: 'Rodamiento seco o gastado (le entró agua o le falta grasa).',
    queHacer: 'Engrasar la chumacera. Si sigue el ruido o se calienta, programar cambio de rodamiento.',
  },
  {
    sintoma: 'La cadena se salió de los piñones',
    causa: 'Atoro: el motor sigue empujando y la cadena "sale de órbita"; puede desajustar el motorreductor.',
    queHacer: 'Parar y bloquear, sacar lo que atoró, volver a montar la cadena y revisar el ajuste del motorreductor.',
  },
]

export const GUIAS: Record<string, Guia> = {
  desaguadorRotativo: {
    clave: 'desaguadorRotativo',
    nombre: 'Desaguador rotativo (filtro rotativo)',
    animacion: 'rotativo',
    queHace: 'Es el primer filtro: separa el agua de mar del pescado. Aquí sale entre el 80 % y el 90 % del agua.',
    comoFunciona:
      'Un cilindro con malla inoxidable de huecos alargados (malla oblonga) gira despacio. Por dentro tiene álabes en espiral, como un tornillo, que van empujando el pescado hacia la salida mientras el agua cae por la malla y se va al tratamiento (PAMA). Unas tuberías con toberas lanzan agua a presión para despegar el pescado y las escamas pegadas a la malla.',
    partes: ['Cilindro con malla oblonga de acero inoxidable', 'Álabes internos (avanzan el pescado)', 'Motorreductor', 'Piñón de fuerza, piñón de ataque y cadena (como una bicicleta)', 'Dos pistas (bandas) donde descansa y gira el cilindro', 'Chumaceras con rodamientos', 'Tubería con toberas de limpieza'],
    diario: ['Lubricar las pistas todos los días.', 'Revisar que las toberas lancen agua y no estén tapadas.', 'Mirar la malla: si hay huecos o zonas picadas, reportarlo.', 'Escuchar la transmisión: sin golpes de cadena ni chillidos.'],
    periodico: ['Cambiar el aceite del motorreductor según su plan (aceite indicado para ese equipo).', 'Engrasar chumaceras.', 'Revisar tensión y desgaste de la cadena y los piñones.', 'En la veda (3 meses sin pesca): mantenimiento general, cambio de malla si está dañada.'],
    fallas: [
      { sintoma: 'Malla con huecos o picada', causa: 'Entró material extraño con el agua de la bahía (fierro, piedras, botellas, madera).', queHacer: 'Reportar con foto o nota de voz; la malla se parcha o se cambia en la siguiente parada.' },
      { sintoma: 'Se atora y el pescado no avanza', causa: 'Llegó camaroncillo: se incrusta en los huecos de la malla.', queHacer: 'Avisar por radio para que la chata pare la descarga; despegar con agua a presión.' },
      ...TRANSMISION_CADENA,
    ],
    dato: 'Capacidad de rotulación: 200 t/h. Hay uno por línea (Sur y Norte).',
  },
  desaguadorVibratorio: {
    clave: 'desaguadorVibratorio',
    nombre: 'Desaguador vibratorio',
    animacion: 'vibratorio',
    queHace: 'Saca el agua que quedó después del rotativo, sacudiendo el pescado sobre una malla.',
    comoFunciona:
      'Es una malla inoxidable montada sobre resortes. Un motor de alta velocidad la hace vibrar (como cuando sientes temblar el piso) y el pescado resbala hacia adelante mientras el agua cae. Como gira rápido, la transmisión es por faja y poleas, no por cadena. Son dos mellizos, con la transmisión por debajo.',
    partes: ['Malla inoxidable', 'Resortes', 'Motor eléctrico', 'Fajas y poleas', 'Chumaceras con rodamientos', 'Estructura'],
    diario: ['Ver que vibre parejo y que el pescado avance sin amontonarse.', 'Revisar que las fajas no estén flojas ("choclonas"): si cabecean al girar, avisar.', 'Revisar que no haya resortes rotos.'],
    periodico: ['Tensar o cambiar fajas.', 'Engrasar chumaceras.', 'Revisar las costuras de la estructura: ahí empieza la corrosión.'],
    fallas: [
      { sintoma: 'Se amontona el pescado y se desborda', causa: 'Camaroncillo: se mete en los huecos de la malla y la tapa.', queHacer: 'Parar la descarga por radio; desatorar con manguera y pala (con el equipo bloqueado).' },
      { sintoma: 'Picaduras y óxido en las uniones', causa: 'Unión de fierro negro con acero inoxidable + agua salada = corrosión galvánica en las costuras.', queHacer: 'Reportar para soldar o reforzar en la parada; pintar y proteger las uniones.' },
      { sintoma: 'La faja se rompe o patina', causa: 'Faja estirada por uso o atoro.', queHacer: 'Cambiar la faja; revisar alineación de poleas.' },
    ],
  },
  transportadorMalla: {
    clave: 'transportadorMalla',
    nombre: 'Transportador de malla',
    animacion: 'malla',
    queHace: 'Sube el pescado hasta la pre-tolva y le da la última sacudida para que suelte el agua.',
    comoFunciona:
      'Es una faja de malla plástica sanitaria (no se oxida, con alma de metal) que avanza jalada por dos cadenas, una a cada lado. Abajo tiene esproques (piñones grandes) y en el centro poleas que sostienen la malla para que no se haga un "seno". Cada 20–30 cm lleva paletas que forman cajoncitos donde sube el pescado. Mide unos 25 m. Un tubo echa aceite sanitario sobre la cadena para lubricarla.',
    partes: ['Malla plástica sanitaria', 'Dos cadenas laterales', 'Esproques (piñones grandes)', 'Poleas de soporte', 'Paletas de avance', 'Platina (pista) bajo la cadena', 'Motorreductores arriba con transmisión por cadena', 'Cajón de drenaje'],
    diario: ['Ver que la lubricación con aceite sanitario funcione.', 'Revisar que las paletas vayan derechas (si se inclinan, se está desalineando).', 'Limpiar con agua caliente al terminar (la anchoveta deja grasa y "baba").'],
    periodico: ['Medir el estiramiento de la cadena; quitar pasos o cambiarla.', 'Revisar el desgaste de la platina por donde corre la cadena.', 'Revisar poleas de soporte: deben girar suaves, no trabadas.', 'En paradas largas, limpieza con solución de soda cáustica (cuidado: blanquea la pintura).'],
    fallas: [
      { sintoma: 'Se descarrila o se rompe la cadena', causa: 'Atoro, falta de mantenimiento o peso; la cadena es de fierro y se gasta.', queHacer: 'Parar toda la línea, bloquear, templar y volver a tender la malla.' },
      { sintoma: 'Paletas inclinadas', causa: 'Golpes por atoros y paradas: la malla se desalinea.', queHacer: 'Reportar para alinear antes de que se descarrile.' },
      { sintoma: 'Polea de soporte gastada o floja', causa: 'Desgaste de la bocina.', queHacer: 'Cambiar la polea o su bocina.' },
    ],
    dato: 'Largo aproximado: 25 m. Uno por línea.',
  },
  pretolva: {
    clave: 'pretolva',
    nombre: 'Pre-tolva',
    animacion: 'tolva',
    queHace: 'Junta el pescado que llega del transportador y lo va soltando a la tolva de pesaje. También deja escurrir agua.',
    comoFunciona: 'Es un cajón con forma de pirámide al revés. El pescado cae de golpe, se acumula y baja a la balanza cuando esta abre.',
    partes: ['Cajón (pirámide invertida)', 'Parte superior de fierro negro', 'Parte inferior de acero inoxidable'],
    diario: ['Vigilar por la cámara que no se forme un "cerro" de pescado.', 'Lavar con manguera al terminar.'],
    periodico: ['Revisar planchas: picaduras y corrosión.'],
    fallas: [
      { sintoma: 'Se forma un cerro y no baja', causa: 'Camaroncillo o exceso de carga.', queHacer: 'Pedir que se pare la línea (hasta la chata) y echar agua con manguera para romperlo.' },
      { sintoma: 'Plancha picada', causa: 'Golpes de material extraño (fierro, piedras).', queHacer: 'Reportar para soldar o cambiar la plancha.' },
    ],
  },
  tolvaPesaje: {
    clave: 'tolvaPesaje',
    nombre: 'Tolva de pesaje (balanza)',
    animacion: 'balanza',
    queHace: 'Pesa el pescado por tandas (batch). Con ese peso se le paga al armador, por eso debe ser exacta e inviolable.',
    comoFunciona:
      'La tolva se llena hasta el peso programado (1.2 a 1.8 t, máximo 2 t), registra el peso en el sistema y abre su compuerta con un pistón de aire. Luego cierra y se vuelve a llenar. Hay dos tolvas mellizas.',
    partes: ['Tolva (embudo)', 'Celdas de carga y sensores inductivos', 'Compuerta con pistón neumático', 'Sistema de aire regulado', 'Tablero electrónico con registro de peso'],
    diario: ['Antes de cada descarga: prueba de pesaje con las pesas patrón.', 'Revisar que no haya fugas de aire en el pistón.', 'Que nada toque la tolva (cualquier roce cambia el peso).'],
    periodico: ['Calibración estática al inicio de cada temporada (marzo y octubre), como exige la ley.', 'Calibración dinámica en la primera semana de pesca, con la empresa certificadora.', 'Revisar pistones y mangueras de aire.'],
    fallas: [
      { sintoma: 'La compuerta no abre o no cierra', causa: 'Falta de aire, pistón suelto o atoro.', queHacer: 'Revisar presión de aire; parar y avisar a mantenimiento.' },
      { sintoma: 'El peso no cuadra con la prueba', causa: 'Celda o sensor descalibrado.', queHacer: 'No seguir pesando; avisar al jefe para recalibrar.' },
    ],
    dato: 'Capacidad: 2 t por tolva. Marca nacional (Pesacón). Operan 2 operadores de tolva desde la cabina, con cámaras y radio.',
  },
  tobogan: {
    clave: 'tobogan',
    nombre: 'Tobogán',
    animacion: 'tobogan',
    queHace: 'Lleva el pescado ya pesado, por gravedad, a la poza que se elija.',
    comoFunciona: 'Son canaletas inclinadas de acero inoxidable con chutes que reparten a cada poza. No tienen motor.',
    partes: ['Canaleta de acero inoxidable', 'Chutes de distribución'],
    diario: ['Lavar al terminar la producción.', 'Revisar que el chute vaya a la poza correcta.'],
    periodico: ['Revisar picaduras y uniones.'],
    fallas: [{ sintoma: 'Picaduras o fugas', causa: 'Corrosión o golpes de material extraño.', queHacer: 'Reportar para reparar en la parada.' }],
    dato: 'Son 4 toboganes.',
  },
  poza: {
    clave: 'poza',
    nombre: 'Poza de almacenamiento',
    animacion: 'poza',
    queHace: 'Guarda el pescado hasta que toque cocinarlo.',
    comoFunciona:
      'Es una piscina de cemento con el piso inclinado para que el pescado resbale hacia el tornillo extractor del fondo. Mientras espera, el pescado suelta sanguaza (agua con sangre); unos drenadores la sacan a un tanque inoxidable y se recupera para hacer harina y aceite. Tiene sensores de nivel.',
    partes: ['Poza de cemento con piso inclinado', 'Drenadores (filtros) de sanguaza', 'Compuerta', 'Sensores de nivel', 'Tornillo extractor en el fondo'],
    diario: ['Revisar el estado del pescado (fresco o con horas) al recibirlo.', 'Cerrar bien la compuerta después de drenar: si se queda abierta, el pescado se sale poco a poco.', 'Al terminar la producción: bajar, bloquear equipos y sacar cabos, redes y objetos extraños.'],
    periodico: ['Revisar drenadores: que no estén tapados.', 'Revisar sensores de nivel.'],
    fallas: [
      { sintoma: 'Objeto extraño atrapado (argollas, cabos, redes)', causa: 'Vienen de las embarcaciones.', queHacer: 'Parar y bloquear los equipos antes de sacarlo. Nunca meter la mano con el equipo energizado.' },
      { sintoma: 'Pescado saliéndose por fuera', causa: 'Se paró el colector o el tornillo de afuera mientras el de la poza seguía avanzando.', queHacer: 'Parar la poza, avisar al jefe de turno; recoger con pala con ayuda de otros operadores.' },
    ],
    dato: 'Son 6 pozas de unas 170–180 t cada una. 2 operadores por turno de 12 h.',
  },
  extractor: {
    clave: 'extractor',
    nombre: 'Tornillo extractor de poza',
    animacion: 'tornillo',
    queHace: 'Saca el pescado del fondo de la poza y lo entrega al colector.',
    comoFunciona: 'Es un tornillo helicoidal (como un tornillo gigante) que gira y empuja el pescado. Se prende por tiempo desde el tablero. Lo mueve un motorreductor con cadena.',
    partes: ['Tornillo helicoidal', 'Motorreductor', 'Piñones y cadena (bajo la guarda)', 'Dos chumaceras con rodamientos'],
    diario: ['Prender los equipos antes de que llegue la materia prima y verificar que giren.', 'Revisar la grasa: hay equipos que se paran por falta de lubricación.', 'Escuchar la transmisión.'],
    periodico: ['Engrasar chumaceras.', 'Templar o cambiar la cadena.', 'Cambio de aceite del motorreductor.'],
    fallas: [...TRANSMISION_CADENA, { sintoma: 'Se planta (se traba)', causa: 'Objeto extraño o exceso de carga.', queHacer: 'Parar, bloquear, sacar el objeto con guantes.' }],
    dato: 'Uno por poza.',
  },
  colector: {
    clave: 'colector',
    nombre: 'Transportador colector (TH)',
    animacion: 'tornillo',
    queHace: 'Junta lo que sale de varias pozas y lo lleva hacia la alimentación de las cocinas.',
    comoFunciona: 'Es un tornillo helicoidal dentro de una canaleta. Los colectores trabajan en cadena: si uno se para y el anterior sigue, el pescado se desborda.',
    partes: ['Tornillo helicoidal', 'Canaleta', 'Motorreductor', 'Cadena y piñones', 'Chumaceras'],
    diario: ['Confirmar que todos los colectores de la línea estén girando (aunque sea automático).', 'Escuchar la transmisión.'],
    periodico: ['Engrasar chumaceras.', 'Templar la cadena.', 'Cambio de aceite del motorreductor.'],
    fallas: [...TRANSMISION_CADENA, { sintoma: 'Pescado desbordándose', causa: 'Un colector se paró y el anterior siguió entregando.', queHacer: 'Parar la línea desde el tablero y avisar.' }],
    dato: 'Son 10 colectores (11 si se trabaja con la bomba Lamella).',
  },
  bombaLamella: {
    clave: 'bombaLamella',
    nombre: 'Bomba Lamella',
    animacion: 'bomba',
    queHace: 'Empuja el pescado de las pozas hasta la tolva de las cocinas.',
    comoFunciona: 'Recibe el pescado en su tolvín de alimentación y lo impulsa por tubería con paletas (lamelas). Es la más nueva: se instaló hace unos 2 años en lugar del elevador de rastras.',
    partes: ['Tolvín de alimentación', 'Bomba de paletas', 'Motor y transmisión', 'Rodamientos', 'Estructura'],
    diario: ['Vigilar que no entre material extraño: la bomba "se planta".', 'Revisar la lubricación y la temperatura del motor.'],
    periodico: ['Revisar paletas y rodamientos.', 'Mantenimiento según manual del fabricante.'],
    fallas: [{ sintoma: 'Se planta (se detiene de golpe)', causa: 'Objeto extraño (argolla, piedra).', queHacer: 'Parar y bloquear; sacar el objeto con guantes; avisar a mantenimiento.' }],
    dato: 'Mueve de 30 a 120 t/h; la planta trabaja hasta 100 t/h.',
  },
  rastra: {
    clave: 'rastra',
    nombre: 'Elevador de rastras',
    animacion: 'rastra',
    queHace: 'Otra forma de subir el pescado al tolvín de las cocinas (alternativa a la bomba Lamella).',
    comoFunciona: 'Es un transportador inclinado con paletas (rastras) que arrastran el pescado hacia arriba, jaladas por cadena.',
    partes: ['Paletas (rastras)', 'Cadena', 'Piñones', 'Motorreductor', 'Chumaceras'],
    diario: ['Revisar que las paletas estén completas y derechas.', 'Escuchar la cadena.'],
    periodico: ['Templar la cadena.', 'Engrasar chumaceras.'],
    fallas: TRANSMISION_CADENA,
  },
  motorCombustion: {
    clave: 'motorCombustion',
    nombre: 'Motor de la chata',
    animacion: 'motor',
    queHace: 'Da la energía para la descarga en la chata: mueve la bomba de vacío y el compresor mediante tomafuerzas.',
    comoFunciona: 'Es un motor a petróleo (C-18 en la línea Norte, Doosan en la Sur). Sus tomafuerzas transmiten el giro a los equipos de descarga.',
    partes: ['Motor diésel', 'Tomafuerzas', 'Turbo', 'Alternador', 'Sistema de enfriamiento'],
    diario: ['Revisar nivel de aceite, refrigerante y combustible antes de arrancar.', 'Ver presión de aceite y temperatura en el tablero.'],
    periodico: ['Cambio de aceite y filtros por horas de trabajo (según el fabricante).', 'Revisar fajas y mangueras.'],
    fallas: [{ sintoma: 'Se calienta', causa: 'Falta de refrigerante o radiador sucio.', queHacer: 'Bajar carga, revisar refrigerante; no abrir el radiador en caliente.' }],
  },
  compresor: {
    clave: 'compresor',
    nombre: 'Compresor / bomba de vacío',
    animacion: 'compresor',
    queHace: 'Generan el vacío que jala el pescado de las bodegas y el aire a presión que lo empuja por las mangueras (sistema Fishman).',
    comoFunciona: 'La bomba de vacío llena los tanques de transferencia succionando; luego el compresor los presuriza y empuja la mezcla hacia la planta. Los tanques se turnan.',
    partes: ['Compresor de tornillo', 'Bomba de vacío', 'Filtro coalescente', 'Intercambiador (enfría el aceite)', 'Válvulas neumáticas'],
    diario: ['Purgar el agua del filtro y del tanque de aire.', 'Revisar temperatura y nivel de aceite.'],
    periodico: ['Cambiar filtros de aire y aceite.', 'Limpiar el intercambiador.'],
    fallas: [{ sintoma: 'No hace vacío o presión', causa: 'Fuga en válvulas o mangueras, filtro tapado.', queHacer: 'Revisar válvulas neumáticas y uniones; avisar a mantenimiento.' }],
  },
  tanque: {
    clave: 'tanque',
    nombre: 'Tanque',
    animacion: 'tanque',
    queHace: 'Recibe y pasa la mezcla de pescado y agua, o guarda aire, según el sistema.',
    comoFunciona: 'En la descarga, los tanques de transferencia A, B y C se llenan con vacío y se vacían con presión, por turnos.',
    partes: ['Cuerpo del tanque', 'Válvulas', 'Sensores', 'Manhole (tapa de inspección)'],
    diario: ['Revisar que las válvulas abran y cierren.', 'Ver que no haya fugas.'],
    periodico: ['Inspección interna y de espesores.', 'Revisar empaquetaduras.'],
    fallas: [{ sintoma: 'Fuga', causa: 'Empaquetadura gastada o corrosión.', queHacer: 'Reportar; cambiar empaquetadura en la parada.' }],
  },
  manguera: {
    clave: 'manguera',
    nombre: 'Manguerón de succión',
    animacion: 'manguera',
    queHace: 'Succiona el pescado de las bodegas del barco.',
    comoFunciona: 'Manguera gruesa y reforzada que entra a la bodega; el vacío jala el pescado con agua de mar.',
    partes: ['Manguera reforzada', 'Acoples', 'Abrazaderas'],
    diario: ['Revisar cortes, aplastamientos y acoples.'],
    periodico: ['Cambiar si tiene desgaste.'],
    fallas: [{ sintoma: 'Pierde succión', causa: 'Fuga en acoples o manguera aplastada.', queHacer: 'Revisar acoples y abrazaderas.' }],
  },
  tablero: {
    clave: 'tablero',
    nombre: 'Tablero eléctrico',
    animacion: 'tablero',
    queHace: 'Controla y protege los motores: desde aquí se prenden, se paran y se bloquean.',
    comoFunciona: 'Tiene interruptores, arrancadores y variadores. El operador ve en pantalla y por cámaras cómo va la línea.',
    partes: ['Interruptores', 'Arrancadores y variadores', 'Botoneras de parada', 'Pantallas'],
    diario: ['Mantener las puertas cerradas y secas.', 'Ver que no haya alarmas activas.'],
    periodico: ['Ajuste de borneras y limpieza (solo electricistas).', 'Termografía.'],
    fallas: [{ sintoma: 'Salta la protección', causa: 'Motor sobrecargado por atoro.', queHacer: 'No rearmar sin revisar el atoro; avisar al electricista.' }],
  },
  motor: {
    clave: 'motor',
    nombre: 'Motor / motorreductor',
    animacion: 'motor',
    queHace: 'Da el movimiento a la máquina.',
    comoFunciona: 'El motor eléctrico gira rápido; el reductor baja la velocidad y aumenta la fuerza. Todo motor lleva rodamientos.',
    partes: ['Motor eléctrico', 'Reductor con aceite', 'Rodamientos', 'Acople o piñón'],
    diario: ['Escuchar ruidos y tocar (con cuidado) si está muy caliente.'],
    periodico: ['Cambio de aceite del reductor.', 'Engrase de rodamientos.'],
    fallas: [{ sintoma: 'Ruido o temperatura alta', causa: 'Rodamiento dañado o falta de aceite.', queHacer: 'Reportar; revisar aceite y rodamientos.' }],
  },
  tomafuerza: {
    clave: 'tomafuerza',
    nombre: 'Toma de fuerza (PTO)',
    animacion: 'motor',
    queHace: 'Conecta el motor diésel con la bomba de vacío o el compresor: es el "embrague" que deja pasar o corta la fuerza del motor.',
    comoFunciona: 'Va montada en el volante del motor. Al accionar la palanca, unas placas de embrague se aprietan y transmiten el giro al eje de salida, que mueve el equipo por medio de un acople o fajas.',
    partes: ['Placas de embrague (orgánicas o sinterizadas)', 'Palanca de accionamiento', 'Eje de salida', 'Rodamientos', 'Carcasa'],
    diario: ['Embragar solo con el motor en baja velocidad.', 'Escuchar ruidos al embragar y revisar que no patine.'],
    periodico: ['Engrasar rodamientos y el mecanismo de la palanca.', 'Ajustar el embrague según el manual del fabricante.', 'Revisar desgaste de placas.'],
    fallas: [
      { sintoma: 'Patina o se calienta', causa: 'Embrague desajustado o placas gastadas.', queHacer: 'Reportar para ajustar o cambiar placas; no forzar con carga.' },
      { sintoma: 'Ruido en el eje', causa: 'Rodamiento seco o dañado.', queHacer: 'Engrasar; si sigue, programar cambio de rodamiento.' },
    ],
  },
  filtroCoalescente: {
    clave: 'filtroCoalescente',
    nombre: 'Filtro coalescente',
    animacion: 'tanque',
    queHace: 'Limpia el aire comprimido: atrapa el aceite y el agua que salen del compresor para que no lleguen a las válvulas ni a los tanques.',
    comoFunciona: 'El aire pasa por un cartucho de fibras muy finas donde las gotitas de aceite y agua se juntan (coalescen), se hacen más grandes, caen al fondo y se purgan.',
    partes: ['Carcasa', 'Cartucho coalescente', 'Purga (manual o automática)', 'Manómetro diferencial'],
    diario: ['Purgar el agua y el aceite acumulados.', 'Mirar el manómetro: si la diferencia de presión sube, el cartucho se está tapando.'],
    periodico: ['Cambiar el cartucho según horas de uso o por diferencia de presión.'],
    fallas: [{ sintoma: 'Sale aceite o agua por las válvulas neumáticas', causa: 'Cartucho saturado o purga tapada.', queHacer: 'Purgar y cambiar el cartucho.' }],
  },
  intercambiador: {
    clave: 'intercambiador',
    nombre: 'Intercambiador de calor',
    animacion: 'tanque',
    queHace: 'Enfría el aceite del compresor usando agua, para que el compresor no se recaliente.',
    comoFunciona: 'El aceite caliente pasa por dentro de tubos o placas y el agua fría por fuera; el calor pasa del aceite al agua sin que se mezclen.',
    partes: ['Haz de tubos o placas', 'Entrada y salida de aceite', 'Entrada y salida de agua', 'Empaquetaduras'],
    diario: ['Ver la temperatura del aceite del compresor.', 'Revisar que no haya fugas.'],
    periodico: ['Limpiar los tubos del lado del agua (sales y suciedad del mar).', 'Cambiar empaquetaduras si gotean.'],
    fallas: [{ sintoma: 'El compresor se calienta', causa: 'Tubos sucios o poco caudal de agua.', queHacer: 'Revisar el paso de agua y programar limpieza.' }],
  },
  tanqueTransferencia: {
    clave: 'tanqueTransferencia',
    nombre: 'Tanque de transferencia',
    animacion: 'tanque',
    queHace: 'Recibe la mezcla de pescado y agua succionada del barco y luego la empuja con aire hacia la planta.',
    comoFunciona: 'Trabaja por ciclos: primero se le hace vacío y se llena desde el manguerón; luego se cierra, se le mete aire a presión y la mezcla sale por la tubería. Los tanques A, B y C se turnan para que el envío no se detenga.',
    partes: ['Cuerpo del tanque', 'Válvulas neumáticas de entrada y salida', 'Sensores de nivel', 'Manhole (tapa de inspección)'],
    diario: ['Revisar que las válvulas abran y cierren a tiempo.', 'Ver que no haya fugas de aire o de mezcla.'],
    periodico: ['Inspección interna (desgaste y corrosión).', 'Cambio de empaquetaduras y revisión de válvulas.'],
    fallas: [{ sintoma: 'El ciclo se queda trabado', causa: 'Válvula neumática que no cierra o sensor de nivel sucio.', queHacer: 'Revisar aire de mando y sensor; avisar a mantenimiento.' }],
  },
  tanqueAire: {
    clave: 'tanqueAire',
    nombre: 'Tanque de aire (pulmón)',
    animacion: 'tanque',
    queHace: 'Guarda aire comprimido para mover las válvulas neumáticas sin que la presión baje de golpe.',
    comoFunciona: 'El compresor lo llena; las válvulas toman aire de ahí cada vez que abren o cierran. Tiene válvula de seguridad por si la presión sube demasiado.',
    partes: ['Tanque', 'Válvula de seguridad', 'Manómetro', 'Purga de agua'],
    diario: ['Purgar el agua del fondo.', 'Ver la presión en el manómetro.'],
    periodico: ['Probar la válvula de seguridad.', 'Inspección del tanque (es un recipiente a presión).'],
    fallas: [{ sintoma: 'Baja la presión', causa: 'Fuga en uniones o purga abierta.', queHacer: 'Buscar la fuga con agua jabonosa y ajustar.' }],
  },
  tolvin: {
    clave: 'tolvin',
    nombre: 'Tolvín de alimentación',
    animacion: 'tolva',
    queHace: 'Recibe el pescado de los colectores y lo entrega parejo a la bomba Lamella.',
    comoFunciona: 'Es un embudo de acero inoxidable sobre la bomba; mantiene un nivel de pescado para que la bomba no trabaje en vacío.',
    partes: ['Embudo de acero inoxidable', 'Sensor de nivel', 'Estructura'],
    diario: ['Vigilar el nivel: ni vacío ni rebalsando.', 'Retirar objetos extraños antes de que lleguen a la bomba.'],
    periodico: ['Revisar planchas y uniones.'],
    fallas: [{ sintoma: 'Rebalsa', causa: 'La bomba se paró o va más lenta que los colectores.', queHacer: 'Parar los colectores y avisar.' }],
  },
  generico: {
    clave: 'generico',
    nombre: 'Equipo',
    animacion: 'generico',
    queHace: 'Forma parte de la línea de producción.',
    comoFunciona: 'Toda máquina que se mueve tiene una transmisión: por cadena si es lenta, por faja si es rápida, y rodamientos donde gira.',
    partes: ['Motor o motorreductor', 'Transmisión (cadena o faja)', 'Chumaceras con rodamientos', 'Estructura'],
    diario: ['Mirar, escuchar y oler: ruidos, vibraciones, fugas o olor a quemado se reportan.'],
    periodico: ['Lubricación según el plan de mantenimiento.', 'Revisión general en la veda.'],
    fallas: TRANSMISION_CADENA,
  },
}

/** Elige la guía según el tipo y el nombre de la máquina. */
export function guiaDe(a: Activo, codigoSistema?: string): Guia {
  const f = (a.familia ?? '').toLowerCase()
  const d = a.descripcion.toLowerCase()
  if (/desaguador rotativo/.test(f)) return GUIAS.desaguadorRotativo
  if (/desaguador vibratorio/.test(f)) return GUIAS.desaguadorVibratorio
  if (/transportador malla/.test(f)) return GUIAS.transportadorMalla
  if (/transportador paletas|rastra/.test(f + d)) return GUIAS.rastra
  if (/pre tolva|pretolva/.test(d)) return GUIAS.pretolva
  if (/tolva pesaje|balanza/.test(d + f)) return GUIAS.tolvaPesaje
  if (/tolva \/ bomba lamella|tolvin/.test(d)) return GUIAS.tolvin
  if (/bomba lamella|lamella/.test(d)) return GUIAS.bombaLamella
  if (/tobogan/.test(f)) return GUIAS.tobogan
  if (/poza almacenamiento/.test(f)) return GUIAS.poza
  if (/transportador helicoidal/.test(f)) return /extraer|poza n/.test(d) && codigoSistema !== 'TMECA' ? GUIAS.extractor : GUIAS.colector
  if (/motor combustion/.test(f)) return GUIAS.motorCombustion
  if (/tomafuerza/.test(f)) return GUIAS.tomafuerza
  if (/filtro/.test(f)) return GUIAS.filtroCoalescente
  if (/intercambiador/.test(f)) return GUIAS.intercambiador
  if (/compresor|bomba vacio/.test(f)) return GUIAS.compresor
  if (/mangu/.test(f)) return GUIAS.manguera
  if (/tanque/.test(f) && codigoSistema === 'TRAMP') return GUIAS.tanqueTransferencia
  if (/tanque/.test(f) && codigoSistema === 'SINEU') return GUIAS.tanqueAire
  if (/tanque|hidroforo/.test(f)) return GUIAS.tanque
  if (/tablero|variador|estabilizador/.test(f)) return GUIAS.tablero
  if (/motor|reductor/.test(f)) return GUIAS.motor
  if (/tolva/.test(f)) return GUIAS.pretolva
  return GUIAS.generico
}
