import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export function Modal({ title, children, onClose, wide = false, sheet = false }: {
  title: string; children: ReactNode; onClose: () => void; wide?: boolean; sheet?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    const previousFocus = document.activeElement
    dialog?.showModal()
    return () => {
      dialog?.close()
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true })
    }
  }, [])
  const close = () => {
    ref.current?.close()
    onClose()
  }
  return (
    <dialog ref={ref} className={`modal ${wide ? 'modal-wide' : ''} ${sheet ? 'modal-sheet' : ''}`} aria-label={title}
      onCancel={event => { event.preventDefault(); close() }} onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className="flex items-center justify-between gap-4 border-b border-[var(--line)] px-6 py-5">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <button className="icon-button" onClick={close} aria-label={`Close ${title}`}><X size={20} /></button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  )
}
