import { ArrowUpRight, Backpack, Siren, VideoCamera, type Icon } from '@phosphor-icons/react'
import { Btn } from '../site/Btn'
import { SectionHeading } from './SectionHeading'

type Capability = {
  icon: Icon
  label: string
  title: string
  badge?: string
  copy: string
  cta: { label: string; to?: string; href?: string; action?: 'workflow' }
}

const capabilities: Capability[] = [
  {
    icon: VideoCamera,
    label: 'Live Monitoring',
    title: 'See Every Feed With Detections Overlaid',
    badge: 'Video + webcam',
    copy: 'Connected cameras and recorded clips stream into one view, with people and objects boxed in real time and the status of every camera at a glance.',
    cta: { label: 'Open the Console', to: '/login' },
  },
  {
    icon: Backpack,
    label: 'Abandoned Object Detection',
    title: 'Know the Moment a Bag Is Left Behind',
    badge: '4 object classes',
    copy: 'YOLO detects bags, backpacks, suitcases, and boxes, and ByteTrack links each one to the person who carried it. When the owner walks away and the object stays put, the clock starts.',
    cta: { label: 'See How Detection Works', action: 'workflow' },
  },
  {
    icon: Siren,
    label: 'Real-Time Alerting',
    title: 'Alerts in Seconds, Not After a Footage Review',
    copy: 'Every alert carries the camera, location, object type, timestamp, unattended duration, and a scene snapshot — pushed instantly to the dashboard over WebSockets.',
    cta: { label: 'Learn About GuardianGaze', to: '/about' },
  },
]

export function HomeCapabilities({ onShowWorkflow }: { onShowWorkflow: () => void }) {
  return (
    <div className="gg-section gg-panel gg-light gg-pad-pre-title overflow-hidden">
      <div className="gg-container gg-grid-container">
        <div className="gg-section-title gg-pre-grid">
          <div className="gg-row">
            <div className="gg-xl-7 gg-item gg-no-margin">
              <div className="gg-section-title__hrtitle">
                <SectionHeading subtitle="What GuardianGaze does">
                  One Dashboard. <span className="gg-t-tone">Every Feed Covered.</span>
                </SectionHeading>
              </div>
            </div>
            <div className="gg-xl-5 gg-item gg-no-margin">
              <div className="gg-section-title__hrdescr">
                <p data-anim="up">
                  Monitoring, detection, and alerting run on the same pipeline and the same dashboard —
                  so officers get a focused stream of alerts instead of a wall of screens.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="gg-row">
          {capabilities.map(({ icon: CapIcon, label, title, badge, copy, cta }) => (
            <div key={label} className="gg-xl-4 gg-item" data-anim="card">
              <div className="gg-card gg-invert gg-pad-4">
                <span className="gg-chip" data-anim="up">
                  <CapIcon />
                </span>
                <p className="gg-subtitle" data-anim="up">
                  {label}
                </p>
                <h3 className="gg-card__title" data-anim="up">
                  {title}
                </h3>
                {badge && (
                  <span className="gg-card__badge" data-anim="up">
                    {badge}
                  </span>
                )}
                <p data-anim="up">{copy}</p>
                <div className="gg-card__cta" data-anim="up">
                  <Btn
                    to={cta.to}
                    href={cta.href}
                    onClick={cta.action === 'workflow' ? onShowWorkflow : undefined}
                    variant="line"
                    icon={ArrowUpRight}
                    slide="right-up"
                  >
                    {cta.label}
                  </Btn>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
