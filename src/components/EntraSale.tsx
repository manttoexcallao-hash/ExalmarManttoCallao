import Icono from './Icono'
import type { Etapa } from '../lib/types'

/** Qué entra y qué sale de una etapa. */
export default function EntraSale({ etapa }: { etapa: Etapa }) {
  return (
    <div className="entra-sale">
      <span><em>Entra</em>{etapa.entrada}</span>
      <Icono nombre="flecha" tam={22} />
      <span><em>Sale</em>{etapa.salida}</span>
    </div>
  )
}
