import { Bell, Brain, Cpu, Database, Lightning, VideoCamera, type Icon } from '@phosphor-icons/react'
import { SectionHeading } from './SectionHeading'

type NodeProps = {
  step?: string
  icon: Icon
  name: string
  sub: string
  badge?: { label: string; filled?: boolean }
  branch?: boolean
  mutedIcon?: boolean
}

function PipeNode({ step, icon: NodeIcon, name, sub, badge, branch, mutedIcon }: NodeProps) {
  return (
    <div className={`gg-cp-node gg-invert ${branch ? 'gg-cp-node--branch' : ''}`}>
      {badge && (
        <span className={`gg-cp-badge ${badge.filled ? 'gg-cp-badge--filled' : 'gg-cp-badge--outline'}`}>
          {badge.label}
        </span>
      )}
      {step && <span className="gg-cp-step">{step}</span>}
      <span className={`gg-cp-icon ${mutedIcon ? 'gg-cp-icon--muted' : ''}`}>
        <NodeIcon />
      </span>
      <p className="gg-cp-name">{name}</p>
      <p className="gg-cp-sub">{sub}</p>
    </div>
  )
}

const flow = {
  stroke: 'var(--accent)',
  strokeWidth: 1.7,
  strokeDasharray: '3 9',
  strokeLinecap: 'round' as const,
  fill: 'none',
}

const head = {
  stroke: 'var(--accent)',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
}

function Arrow() {
  return (
    <div className="gg-cp-arrow" aria-hidden>
      <svg viewBox="0 0 64 24" width="64" height="24">
        <path className="gg-cp-flow" d="M2 12H54" {...flow} />
        <path d="M51 7.5 57 12l-6 4.5" {...head} />
      </svg>
    </div>
  )
}

function ForkOut() {
  return (
    <div className="gg-cp-fork" aria-hidden>
      <svg viewBox="0 0 72 420" width="72" height="420">
        <path d="M0 210c40 0 30 135 72 135" stroke="var(--st-medium)" strokeWidth="1.5" fill="none" />
        <path className="gg-cp-flow" d="M0 210c40 0 30-135 72-135" {...flow} />
        <path className="gg-cp-flow" d="M0 210c40 0 30 135 72 135" {...flow} />
        <path d="m64 71 8 4-8 4M64 341l8 4-8 4" {...head} />
      </svg>
    </div>
  )
}

function ForkIn() {
  return (
    <div className="gg-cp-fork" aria-hidden>
      <svg viewBox="0 0 72 420" width="72" height="420">
        <path d="M0 345c40 0 32-135 72-135" stroke="var(--st-medium)" strokeWidth="1.5" fill="none" />
        <path className="gg-cp-flow" d="M0 75c40 0 32 135 72 135" {...flow} />
        <path className="gg-cp-flow" d="M0 345c40 0 32-135 72-135" {...flow} />
        <path d="m64 206 8 4-8 4" {...head} />
      </svg>
    </div>
  )
}

/** The "From Camera to Alert" flow chart (also shown in the "See How It Works" pop-up). */
export function PipelineDiagram() {
  return (
    <div className="gg-cp-scroll">
      <div className="gg-cp-pipeline">
        <PipeNode
          step="01 · Capture"
          icon={VideoCamera}
          name="Your video source"
          sub="Recorded clip, looped video, or live webcam."
        />
        <Arrow />
        <PipeNode
          step="02 · Analyse"
          icon={Brain}
          name="YOLO + ByteTrack"
          sub="Detect, track, and time every unattended object."
          badge={{ label: 'Core' }}
        />
        <ForkOut />
        <div className="gg-cp-fork-col">
          <PipeNode
            branch
            icon={Lightning}
            name="GPU inference"
            sub="Smooth real-time detection and tracking."
            badge={{ label: 'Recommended', filled: true }}
          />
          <div className="gg-cp-or gg-invert">or</div>
          <PipeNode
            branch
            mutedIcon
            icon={Cpu}
            name="CPU inference"
            sub="A lightweight YOLO model at a reduced frame rate — no GPU needed."
            badge={{ label: 'Lightweight' }}
          />
        </div>
        <ForkIn />
        <PipeNode
          step="03 · Act"
          icon={Bell}
          name="Real-time alerts & dashboard"
          sub="Instant WebSocket alerts and a live monitoring view."
        />
        <Arrow />
        <PipeNode
          step="04 · Record"
          icon={Database}
          name="Incident history"
          sub="Every alert stored for statistics and reports."
        />
      </div>
    </div>
  )
}

export function HomePipeline() {
  return (
    <div id="how-it-works" className="gg-section gg-pad-default overflow-hidden">
      <div className="gg-container gg-grid-container">
        <div className="gg-section-title gg-pre-grid">
          <div className="gg-row">
            <div className="gg-xl-7 gg-item gg-no-margin">
              <div className="gg-section-title__hrtitle">
                <SectionHeading subtitle="How it fits together">From Camera to Alert</SectionHeading>
              </div>
            </div>
            <div className="gg-xl-5 gg-item gg-no-margin">
              <div className="gg-section-title__hrdescr">
                <p data-anim="up">
                  Every frame flows through one pipeline. Detection and tracking run on the backend,
                  and with or without a GPU, the dashboard only ever receives what matters.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="gg-row" data-anim="up">
          <div className="gg-item gg-no-margin">
            <PipelineDiagram />
          </div>
        </div>
      </div>
    </div>
  )
}
