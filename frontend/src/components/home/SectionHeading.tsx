import type { ReactNode } from 'react'

/** Small sage label above a big heading whose letters brighten on scroll. */
export function SectionHeading({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  return (
    <>
      <p className="gg-subtitle" data-anim="up">
        {subtitle}
      </p>
      <h2 data-anim="reveal">{children}</h2>
    </>
  )
}
