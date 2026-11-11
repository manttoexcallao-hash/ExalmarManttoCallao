import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Ventana modal con el <dialog> nativo del navegador: atrapa el foco del teclado,
 * se cierra con Esc o con sus botones.
 */
export default function Dialogo({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault()
        onCerrar()
      }}
    >
      <div className="modal-cuerpo">{children}</div>
    </dialog>
  )
}
