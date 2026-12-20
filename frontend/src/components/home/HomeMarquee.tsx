import { useRef } from 'react'
import { gsap, prefersReducedMotion, ScrollTrigger, useGSAP } from '../../lib/motion'

const words = ['Unattended Objects', 'Real-Time Alerts', 'No New Cameras', 'Instant Response']

function Star() {
  return (
    <svg viewBox="0 0 80 80" className="gg-marquee__star" fill="currentColor" aria-hidden>
      <path d="M40 0c1.6 25.2 14.8 38.4 40 40-25.2 1.6-38.4 14.8-40 40-1.6-25.2-14.8-38.4-40-40C25.2 38.4 38.4 25.2 40 0Z" />
    </svg>
  )
}

export function HomeMarquee() {
  const rootRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion() || !trackRef.current) return
      const wrap = gsap.utils.wrap(0, 50)
      // Track holds two identical halves, so drifting right by 50% and wrapping is seamless.
      const loop = gsap.to(trackRef.current, {
        xPercent: '+=50',
        duration: 30,
        ease: 'none',
        repeat: -1,
        paused: true,
        modifiers: { xPercent: (x: string) => String(wrap(parseFloat(x))) },
      })

      const visibility = ScrollTrigger.create({
        trigger: rootRef.current,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => (self.isActive ? loop.resume() : loop.pause()),
      })

      // Scrolling speeds the marquee up, then it eases back to normal.
      const settle = gsap.to(loop, { timeScale: 1, duration: 1.5, paused: true })
      const clamp = gsap.utils.clamp(1, 6)
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
          if (!visibility.isActive) return
          loop.timeScale(clamp(Math.abs(self.getVelocity() / 200)))
          settle.invalidate().restart()
        },
      })
    },
    { scope: rootRef },
  )

  const items = [...words, ...words]

  return (
    <div className="gg-section gg-pad-marquee">
      <div className="gg-container gg-full">
        <div ref={rootRef} className="gg-marquee">
          <p className="gg-sr-only">{words.join(' · ')}</p>
          <div ref={trackRef} className="gg-marquee__track" aria-hidden>
            {items.map((word, i) => (
              <div key={i} className="gg-marquee__item">
                <p className="gg-marquee__text">{word}</p>
                <Star />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
