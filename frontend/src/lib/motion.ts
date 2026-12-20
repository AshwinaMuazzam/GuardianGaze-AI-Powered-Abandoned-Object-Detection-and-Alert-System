import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'
import type Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)

export { gsap, ScrollTrigger, SplitText, useGSAP }

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// The marketing layout owns a single Lenis instance; components reach it through here.
let currentLenis: Lenis | null = null

export function setLenis(lenis: Lenis | null) {
  currentLenis = lenis
}

export function getLenis() {
  return currentLenis
}

export function scrollToTop() {
  const reduce = prefersReducedMotion()
  if (currentLenis) {
    currentLenis.scrollTo(0, {
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
      immediate: reduce,
    })
  } else {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }
}
