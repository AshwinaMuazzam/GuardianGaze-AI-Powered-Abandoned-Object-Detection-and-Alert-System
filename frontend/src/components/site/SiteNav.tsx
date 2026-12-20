import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import '../../styles/nav-dropdown.css'

const links = [
  { to: '/about', label: 'About us' },
  { to: '/contact', label: 'Contact' },
]

type SiteNavProps = {
  /** Not used any more (the menu is a small dropdown now); kept so callers don't break. */
  onMenuVisibleChange?: (visible: boolean) => void
}

export function SiteNav(_props: SiteNavProps) {
  const { pathname } = useLocation()
  // The menu is "open" only on the page where it was opened, so going to another page closes it.
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = openPath === pathname
  const navRef = useRef<HTMLElement>(null)
  const burgerRef = useRef<HTMLButtonElement>(null)

  const close = () => setOpenPath(null)

  // Close on Escape or when clicking anywhere outside the menu.
  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenPath(null)
        burgerRef.current?.focus()
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) setOpenPath(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  // Swap the hamburger to dark when it floats over a light panel.
  useEffect(() => {
    const nav = navRef.current
    const burger = burgerRef.current
    if (!nav || !burger) return
    let queued = false

    function check() {
      queued = false
      const rect = burger!.getBoundingClientRect()
      const under = document
        .elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
        .find((el) => !nav!.contains(el))
      const isLight =
        !!under && getComputedStyle(under).getPropertyValue('--base').trim().toLowerCase() === '#f4f6f0'
      nav!.classList.toggle('is-over-light', isLight)
    }

    function schedule() {
      if (queued) return
      queued = true
      requestAnimationFrame(check)
    }

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    const timer = window.setTimeout(schedule, 800)
    schedule()
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.clearTimeout(timer)
    }
  }, [pathname])

  return (
    <nav ref={navRef} className={`gg-nav ${open ? 'is-dropdown-open' : ''}`} data-lenis-prevent="">
      <div className="gg-nav__contain" data-loading-fade>
        <div className="gg-dropdown">
          <button
            ref={burgerRef}
            type="button"
            className="gg-hamburger"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="gg-dropdown-menu"
            onClick={() => setOpenPath(open ? null : pathname)}
          >
            <span className="gg-hamburger__base" />
            <span className="gg-hamburger__line gg-hamburger__line--a" />
            <span className="gg-hamburger__line gg-hamburger__line--b" />
          </button>

          {open && (
            <ul id="gg-dropdown-menu" className="gg-dropdown__panel">
              {links.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="gg-dropdown__link"
                    aria-current={pathname === link.to ? 'page' : undefined}
                    onClick={close}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </nav>
  )
}
