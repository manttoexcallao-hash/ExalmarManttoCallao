import Dialogo from './Dialogo'
import Icono from './Icono'
import { useCatalogo } from '../lib/contexto'
import type { NombreIcono } from '../lib/util'

export default function Ayuda({ onCerrar }: { onCerrar: () => void }) {
  const { esJefe, esTrabajador } = useCatalogo()
  const pasos: [NombreIcono, string, string][] = esTrabajador
    ? [
        ['casa', 'Elige el área', 'Toca la foto del área donde está el problema: Descarga o Recepción.'],
        ['micro', 'Cuenta qué pasó', 'Graba una nota de voz o marca lo que notaste: no hace falta escribir.'],
        ['engranaje', 'La máquina es opcional', 'Si sabes cuál es, elígela de la lista; si no, envía igual.'],
        ['historial', 'Sigue tu reporte', 'En "Mis reportes" ves si ya lo están atendiendo o si ya se resolvió.'],
      ]
    : esJefe
    ? [
        ['barco', 'Mira la planta', 'En Inicio ves el estado de todo y en "Flujograma" cómo se conecta cada máquina.'],
        ['alerta', 'Atiende los reportes', 'En "Reportes" están los nuevos, los que se están atendiendo y los resueltos, con su nota de voz.'],
        ['historial', 'Revisa el histórico', 'En "Histórico" ves qué máquinas fallan más, cuánto tardan en arreglarse y puedes descargarlo para Excel.'],
        ['equipo', 'Organiza a tu equipo', 'En "Equipo" das el rol de encargado de área o de trabajador a cada persona.'],
      ]
    : [
        ['casa', 'Entra a tu área', 'En "Mi área" aparecen solo las máquinas que te tocan cuidar.'],
        ['alerta', 'Atiende los reportes', 'En "Reportes" toca "Lo atiendo" y, cuando quede listo, "Resolver" y cuenta qué se hizo.'],
        ['llave', 'Aprende a cuidarla', 'En cada máquina, la pestaña "Cómo cuidarla" dice qué revisar cada día y las fallas típicas.'],
        ['historial', 'Revisa el histórico', 'En "Histórico" ves todo lo que pasó en tu área y qué máquinas fallan más.'],
      ]

  return (
    <Dialogo titulo="¿Cómo se usa?" onCerrar={onCerrar}>
        <h2>¿Cómo se usa?</h2>
        <ol className="pasos-ayuda">
          {pasos.map(([ic, t, d], i) => (
            <li key={t}>
              <span className="num">{i + 1}</span>
              <Icono nombre={ic} tam={28} />
              <span><b>{t}</b>{d}</span>
            </li>
          ))}
        </ol>
        <button type="button" className="btn grande" onClick={onCerrar}>Entendido</button>
    </Dialogo>
  )
}
