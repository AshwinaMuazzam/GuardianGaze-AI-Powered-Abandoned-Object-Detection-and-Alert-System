import { ArrowDown, Crosshair, Siren, VideoCamera, type Icon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { prefersReducedMotion } from '../../lib/motion'
import { Btn } from '../site/Btn'
import { FeedScene, type FeedVariant } from '../site/FeedScene'

const slides: { variant: FeedVariant; label: string; icon: Icon }[] = [
  { variant: 'overview', label: 'Concourse View', icon: VideoCamera },
  { variant: 'tracking', label: 'Object Tracking', icon: Crosshair },
  { variant: 'alert', label: 'Unattended Alert', icon: Siren },
]

export function HomeHero({ onShowWorkflow }: { onShowWorkflow: () => void }) {
  const [active, setActive] = useState(0)
  // Bumping this restarts the autoplay timer after a manual tab click.
  const [cycle, setCycle] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const timer = window.setInterval(() => setActive((i) => (i + 1) % slides.length), 5000)
    return () => window.clearInterval(timer)
  }, [cycle])

  return (
    <div className="gg-hero">
      <div className="gg-hero__wrap">
        <div className="gg-hero__left">
          <div className="gg-hero__badge">
            <span className="gg-hero__badge-dot" />
            <span>AI-powered abandoned object detection</span>
          </div>
          <h1 className="gg-hero__title">
            Your Cameras See Every Bag.
            <br />
            <span className="gg-hero__gradient">Nobody Sees the One Left Behind.</span>
          </h1>
          <p className="gg-hero__sub">
            GuardianGaze turns your existing camera feeds into real-time abandoned-object alerts —
            spotting unattended bags, backpacks, suitcases, and boxes and pushing them straight to
            your security team's dashboard.
          </p>
          <div className="gg-hero__ctas">
            <Btn onClick={onShowWorkflow} variant="outline" icon={ArrowDown} slide="down">
              See How It Works
            </Btn>
          </div>
        </div>

        <div className="gg-hero__right">
          <div className="gg-monitor">
            <div className="gg-monitor__header">
              <div className="gg-monitor__dots" aria-hidden>
                <span className="gg-monitor__dot bg-[#ef4444]" />
                <span className="gg-monitor__dot bg-[#f59e0b]" />
                <span className="gg-monitor__dot bg-[#10b981]" />
              </div>
              <div className="gg-monitor__title">GuardianGaze Live Feed // CAM-02</div>
              <div className="gg-monitor__status">
                <span className="gg-monitor__live" />
                <span>REC</span>
              </div>
            </div>

            <div className="gg-monitor__screen">
              {slides.map((slide, i) => (
                <div
                  key={slide.variant}
                  className={`gg-monitor__slide ${i === active ? 'is-active' : ''}`}
                  aria-hidden={i !== active}
                >
                  <FeedScene variant={slide.variant} />
                </div>
              ))}
            </div>

            <div className="gg-monitor__tabs" role="tablist" aria-label="Camera views">
              {slides.map(({ label, icon: TabIcon }, i) => (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  className={`gg-monitor__tab ${i === active ? 'is-active' : ''}`}
                  onClick={() => {
                    setActive(i)
                    setCycle((c) => c + 1)
                  }}
                >
                  <i className="gg-icon" aria-hidden>
                    <TabIcon />
                  </i>
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
