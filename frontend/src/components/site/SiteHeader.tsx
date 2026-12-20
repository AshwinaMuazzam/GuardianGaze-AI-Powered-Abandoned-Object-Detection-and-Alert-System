import { ArrowUpRight } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { Btn } from './Btn'
import { Logo } from './Logo'

export function SiteHeader({ menuVisible }: { menuVisible: boolean }) {
  const { user } = useAuth()
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    const onScroll = () => setHidden(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`gg-header ${hidden ? 'is-hidden' : ''} ${menuVisible ? 'menu-is-visible' : ''}`}
    >
      <div className="relative flex" data-loading-fade>
        <Logo />
      </div>
      <div className="gg-header__controls" data-loading-fade>
        {user ? (
          <Btn
            to={`/${user.username}/dashboard`}
            variant="outline"
            icon={ArrowUpRight}
            slide="right-up"
            mobileIcon
          >
            Dashboard
          </Btn>
        ) : (
          <Btn to="/login" variant="outline" icon={ArrowUpRight} slide="right-up" mobileIcon>
            Login/Signup
          </Btn>
        )}
      </div>
    </header>
  )
}
