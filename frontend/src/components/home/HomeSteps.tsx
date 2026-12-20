import { Bell, Scan, Timer, VideoCamera } from '@phosphor-icons/react'
import { SectionHeading } from './SectionHeading'

const steps = [
  {
    icon: VideoCamera,
    title: 'Connect a Video Source',
    copy: 'Upload a recorded clip, loop a video as a simulated camera, or plug in a live webcam. No new hardware, no rewiring.',
  },
  {
    icon: Scan,
    title: 'Detect People & Objects',
    copy: 'A pretrained YOLO model finds people, bags, backpacks, suitcases, and boxes in every frame.',
  },
  {
    icon: Timer,
    title: 'Track & Time',
    copy: 'ByteTrack follows each object across frames and links it to its owner. Separated and stationary? A configurable countdown begins.',
  },
  {
    icon: Bell,
    title: 'Alert & Respond',
    copy: 'Past the threshold, an alert lands on the dashboard instantly. Officers mark it Resolved, False Alarm, or Under Investigation.',
  },
]

export function HomeSteps() {
  return (
    <div className="gg-section gg-pad-default">
      <div className="gg-container gg-grid-container">
        <div className="gg-section-title gg-pre-grid">
          <div className="gg-row">
            <div className="gg-xl-5 gg-item gg-no-margin">
              <div className="gg-section-title__hrtitle">
                <SectionHeading subtitle="How it works">
                  From Feed to Alert. <span className="gg-t-tone">In Seconds.</span>
                </SectionHeading>
              </div>
            </div>
          </div>
        </div>

        <div className="gg-row">
          {steps.map(({ icon: StepIcon, title, copy }, i) => (
            <div key={title} className="gg-md-6 gg-xl-3 gg-item" data-anim="card">
              <div className="gg-step-card gg-invert">
                <div className="gg-step-card__head">
                  <span className="gg-step-card__num">{String(i + 1).padStart(2, '0')}</span>
                  <i className="gg-icon gg-step-card__icon" aria-hidden>
                    <StepIcon />
                  </i>
                </div>
                <h3 className="gg-step-card__title">{title}</h3>
                <p className="gg-step-card__copy">{copy}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
