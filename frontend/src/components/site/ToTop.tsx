import { ArrowUp } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { scrollToTop } from '../../lib/motion'

export function ToTop() {
  const [visible, setVisible] = useState(false)
  const progressRef = useRef<SVGCircleElement>(null)

  useEffect(() => {
    function onScroll() {
      const scroll = window.scrollY
      setVisible(scroll > window.innerHeight * 0.8)
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(Math.max(scroll / max, 0), 1) : 0
      progressRef.current?.style.setProperty('stroke-dashoffset', String(1 - progress))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <button
      type="button"
      className={`gg-to-top ${visible ? 'is-visible' : ''}`}
      aria-label="Back to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      onClick={scrollToTop}
    >
      <svg className="gg-to-top__ring" viewBox="0 0 48 48" aria-hidden>
        <circle className="gg-to-top__track" cx="24" cy="24" r="22.5" pathLength="1" />
        <circle ref={progressRef} className="gg-to-top__progress" cx="24" cy="24" r="22.5" pathLength="1" />
      </svg>
      <i className="gg-icon gg-to-top__icon" aria-hidden>
        <ArrowUp weight="bold" />
      </i>
    </button>
  )
}
