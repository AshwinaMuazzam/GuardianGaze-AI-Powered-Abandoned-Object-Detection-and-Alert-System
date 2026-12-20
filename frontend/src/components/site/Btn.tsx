import type { Icon } from '@phosphor-icons/react'
import type { MouseEventHandler } from 'react'
import { Link } from 'react-router-dom'
import { newTabProps } from '../../lib/links'

/** Caption that rolls letter by letter on hover (two stacked copies of the text). */
export function AnimCaption({ text }: { text: string }) {
  const letters = Array.from(text)
  const block = (
    <span className="block whitespace-nowrap" aria-hidden>
      {letters.map((char, i) => (
        <span key={i} className="gg-btn__letter" style={{ transitionDelay: `${i * 30}ms` }}>
          {char === ' ' ? ' ' : char}
        </span>
      ))}
    </span>
  )

  return (
    <span className="gg-btn__caption">
      <span className="gg-sr-only">{text}</span>
      {block}
      {block}
    </span>
  )
}

type BtnProps = {
  children: string
  /** Internal route. */
  to?: string
  /** In-page anchor or external URL. */
  href?: string
  onClick?: MouseEventHandler<HTMLElement>
  variant: 'sage' | 'outline' | 'line' | 'line-xsmall'
  size?: 'default' | 'large'
  icon?: Icon
  slide?: 'right' | 'right-up' | 'down'
  anim?: boolean
  noDelay?: boolean
  mobileIcon?: boolean
  className?: string
}

export function Btn({
  children,
  to,
  href,
  onClick,
  variant,
  size = 'default',
  icon: IconComponent,
  slide,
  anim = true,
  noDelay = false,
  mobileIcon = false,
  className = '',
}: BtnProps) {
  const filled = variant === 'sage' || variant === 'outline'
  const classes = [
    'gg-btn',
    filled && (size === 'large' ? 'gg-btn-large' : 'gg-btn-default'),
    `gg-btn-${variant}`,
    anim && 'gg-btn-anim',
    slide && `gg-slide-${slide}`,
    noDelay && 'gg-anim-no-delay',
    mobileIcon && 'gg-btn-mobile-icon',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      {anim ? <AnimCaption text={children} /> : <span className="gg-btn__caption">{children}</span>}
      {IconComponent && (
        <i className="gg-icon" aria-hidden>
          <IconComponent weight="regular" />
        </i>
      )}
    </>
  )

  if (to) {
    return (
      <Link
        to={to}
        className={classes}
        onClick={onClick}
        aria-label={children}
        {...newTabProps(to)}
      >
        {content}
      </Link>
    )
  }

  if (!href) {
    return (
      <button type="button" className={classes} onClick={onClick} aria-label={children}>
        {content}
      </button>
    )
  }

  return (
    <a href={href} className={classes} onClick={onClick} aria-label={children}>
      {content}
    </a>
  )
}
