import type { RefObject } from 'react'
import { gsap, prefersReducedMotion, ScrollTrigger, SplitText, useGSAP } from '../../lib/motion'

/**
 * Scroll animations for every element under `scope`, driven by data attributes:
 *   data-anim="up"       fade + rise when the element enters the viewport
 *   data-anim="reveal"   heading letters brighten as you scroll past (scrubbed)
 *   data-anim="card"     cards rise in batches of three
 *   data-anim="zoom-out" squeezed, rounded block that settles into place (scrubbed)
 *   data-anim="drop"     footer wordmark slides down from behind the page (scrubbed)
 * Everything is rebuilt whenever `key` changes (i.e. on route change).
 */
export function useSiteAnimations(scope: RefObject<HTMLElement | null>, key: string) {
  useGSAP(
    () => {
      if (prefersReducedMotion() || !scope.current) return
      const q = gsap.utils.selector(scope)

      q('[data-anim="reveal"]').forEach((el: HTMLElement) => {
        const split = SplitText.create(el, { type: 'words, chars' })
        gsap.from(split.chars, {
          opacity: 0.2,
          stagger: 0.1,
          scrollTrigger: { trigger: el, start: 'top 80%', end: 'top 20%', scrub: true },
        })
      })

      // Start as soon as the element's top reaches the bottom of the viewport, but never
      // so late that elements near the end of the page can't be reached.
      const tail = () => Math.max(240, window.innerHeight * 0.3)
      const startFor = (el: HTMLElement) => () => {
        const offsetY = Number(gsap.getProperty(el, 'y')) || 0
        const top = el.getBoundingClientRect().top + window.scrollY - offsetY - window.innerHeight
        return Math.max(0, Math.min(top, ScrollTrigger.maxScroll(window) - tail()))
      }

      q('[data-anim="up"]').forEach((el: HTMLElement) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 50 },
          {
            opacity: 1,
            y: 0,
            ease: 'sine.out',
            scrollTrigger: { trigger: el, start: startFor(el), toggleActions: 'play none none reverse' },
          },
        )
      })

      const cards = q('[data-anim="card"]')
      if (cards.length) {
        gsap.set(cards, { y: 50, opacity: 0 })
        ScrollTrigger.batch(cards, {
          interval: 0.1,
          batchMax: 3,
          onEnter: (batch) =>
            gsap.to(batch, { opacity: 1, y: 0, ease: 'sine', stagger: { each: 0.15, grid: [1, 3] }, overwrite: true }),
          onLeave: (batch) => gsap.set(batch, { opacity: 1, y: 0, overwrite: true }),
          onEnterBack: (batch) => gsap.to(batch, { opacity: 1, y: 0, stagger: 0.15, overwrite: true }),
          onLeaveBack: (batch) => gsap.set(batch, { opacity: 0, y: 50, overwrite: true }),
        })
      }

      q('[data-anim="zoom-out"]').forEach((el: HTMLElement) => {
        const radius = getComputedStyle(el).getPropertyValue('--radius-l').trim() || '50px'
        gsap.fromTo(
          el,
          { borderRadius: '200px', scaleX: 1.14 },
          {
            borderRadius: radius,
            scaleX: 1,
            ease: 'power4.inOut',
            scrollTrigger: { trigger: el, start: 'top 82%', end: 'top 14%', scrub: true },
          },
        )
      })

      q('[data-anim="drop"]').forEach((el: HTMLElement) => {
        gsap.fromTo(
          el,
          { yPercent: -100 },
          {
            yPercent: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: el.closest('[data-footer-trigger]') ?? el,
              start: 'top 99%',
              end: 'top 24%',
              scrub: true,
            },
          },
        )
      })

      ScrollTrigger.refresh()
    },
    { scope, dependencies: [key], revertOnUpdate: true },
  )
}
