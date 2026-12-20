import { X } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { getLenis } from '../../lib/motion'
import '../../styles/workflow-modal.css'
import { PipelineDiagram } from './HomePipeline'

/** Full-width pop-up with the "From Camera to Alert" diagram. */
export function WorkflowModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    getLenis()?.stop() // page behind stops scrolling
    closeRef.current?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      getLenis()?.start()
      opener?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="gg-wf" onClick={onClose} data-lenis-prevent="">
      <div
        className="gg-wf__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gg-wf-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button ref={closeRef} type="button" className="gg-wf__close" aria-label="Close" onClick={onClose}>
          <X weight="bold" />
        </button>

        <div className="gg-wf__head">
          <div>
            <p className="gg-wf__kicker">How it fits together</p>
            <h2 id="gg-wf-title" className="gg-wf__title">
              From Camera to Alert
            </h2>
          </div>
          <p className="gg-wf__lead">
            Every frame flows through one pipeline. Detection and tracking run on the backend, and with or without a
            GPU, the dashboard only ever receives what matters.
          </p>
        </div>

        <PipelineDiagram />
      </div>
    </div>
  )
}
