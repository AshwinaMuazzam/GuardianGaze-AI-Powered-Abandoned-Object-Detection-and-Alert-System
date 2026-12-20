import Lenis from 'lenis'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { getLenis, gsap, prefersReducedMotion, ScrollTrigger, setLenis } from '../../lib/motion'
import { LogoMark } from '../site/Logo'
import { SiteFooter } from '../site/SiteFooter'
import { SiteHeader } from '../site/SiteHeader'
import { SiteNav } from '../site/SiteNav'
import { ToTop } from '../site/ToTop'
import { useSiteAnimations } from '../site/useSiteAnimations'
import '../../styles/site.css'

export function MarketingLayout() {
  const { pathname } = useLocation()
  const rootRef = useRef<HTMLDivElement>(null)
  const loaderRef = useRef<HTMLDivElement>(null)
  const [loaderDone, setLoaderDone] = useState(false)
  const [menuVisible, setMenuVisible] = useState(false)
  const isHome = pathname === '/'

  // Page background + smooth scrolling for the lifetime of the marketing site.
  useEffect(() => {
    const html = document.documentElement
    html.classList.add('gg-root')

    const lenis = new Lenis({ smoothWheel: !prefersReducedMotion(), anchors: true })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(100, 1000 / 60)
    setLenis(lenis)

    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)

    return () => {
      window.removeEventListener('load', refresh)
      gsap.ticker.remove(tick)
      lenis.destroy()
      setLenis(null)
      html.classList.remove('gg-root')
    }
  }, [])

  // Loader fades out, then the header controls fade in.
  useEffect(() => {
    const reduce = prefersReducedMotion()
    const tween = gsap.to(loaderRef.current, {
      opacity: 0,
      duration: reduce ? 0.2 : 0.5,
      delay: 0.3,
      ease: 'power2.inOut',
      onComplete: () => setLoaderDone(true),
    })
    const fades = rootRef.current?.querySelectorAll('[data-loading-fade]')
    if (fades?.length && !reduce) {
      gsap.fromTo(fades, { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 0.5, ease: 'none' })
    }
    return () => {
      tween.kill()
    }
  }, [])

  // New page starts at the top.
  useLayoutEffect(() => {
    getLenis()?.scrollTo(0, { immediate: true, force: true })
    window.scrollTo(0, 0)
  }, [pathname])

  useSiteAnimations(rootRef, pathname)

  return (
    <div ref={rootRef} className="gg-site">
      {!loaderDone && (
        <div ref={loaderRef} className="gg-loader" aria-hidden>
          <div className="gg-loader__icon">
            <LogoMark />
          </div>
        </div>
      )}

      <SiteNav onMenuVisibleChange={setMenuVisible} />
      <SiteHeader menuVisible={menuVisible} />

      <main className="relative">
        {isHome ? (
          <Outlet />
        ) : (
          <div className="gg-inner-page">
            <section className="gg-section gg-panel gg-light">
              <Outlet />
            </section>
          </div>
        )}
      </main>

      <SiteFooter />
      <ToTop />
    </div>
  )
}
