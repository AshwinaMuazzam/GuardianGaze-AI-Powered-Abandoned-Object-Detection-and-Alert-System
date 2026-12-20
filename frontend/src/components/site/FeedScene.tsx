import { useId } from 'react'

/*
 * Illustrated CCTV frame of a concourse, used in the hero monitor and the CTA.
 * Placeholder art until real annotated screenshots from the detection pipeline are
 * dropped in (swap the <FeedScene> for an <img> in HomeHero / HomeCta).
 */

export type FeedVariant = 'overview' | 'tracking' | 'alert'

type Person = { id: number; x: number; y: number; s: number; tone: string }
type Bag = { id: number; kind: 'backpack' | 'suitcase' | 'box'; x: number; y: number; s: number; owner?: number }

const SAGE = '#9fb57f'
const AMBER = '#f5b33d'
const RED = '#ef4444'
const MONO = 'ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace'

const crowd: Person[] = [
  { id: 12, x: 380, y: 905, s: 1.18, tone: '#0e120c' },
  { id: 15, x: 760, y: 712, s: 0.86, tone: '#151b12' },
  { id: 18, x: 1150, y: 830, s: 1.02, tone: '#11160f' },
  { id: 21, x: 560, y: 628, s: 0.68, tone: '#1a2116' },
  { id: 9, x: 1310, y: 618, s: 0.64, tone: '#1a2116' },
]

const bags: Bag[] = [
  { id: 7, kind: 'backpack', x: 462, y: 905, s: 1.18, owner: 12 },
  { id: 3, kind: 'suitcase', x: 826, y: 712, s: 0.86, owner: 15 },
  { id: 4, kind: 'box', x: 1232, y: 830, s: 1.02, owner: 18 },
]

// In the alert frame the suitcase owner has walked off; everyone else has moved a little.
const alertCrowd: Person[] = [
  { id: 12, x: 300, y: 915, s: 1.2, tone: '#0e120c' },
  { id: 18, x: 1190, y: 840, s: 1.04, tone: '#11160f' },
  { id: 21, x: 610, y: 630, s: 0.68, tone: '#1a2116' },
  { id: 15, x: 1440, y: 600, s: 0.6, tone: '#1a2116' },
]

const alertBags: Bag[] = [
  { id: 7, kind: 'backpack', x: 382, y: 915, s: 1.2, owner: 12 },
  { id: 3, kind: 'suitcase', x: 826, y: 712, s: 0.86 },
  { id: 4, kind: 'box', x: 1272, y: 840, s: 1.04, owner: 18 },
]

function personBox(p: Person) {
  return { x: p.x - 40 * p.s, y: p.y - 186 * p.s, w: 80 * p.s, h: 190 * p.s }
}

function bagBox(b: Bag) {
  const size = b.kind === 'suitcase' ? { w: 62, h: 92 } : b.kind === 'box' ? { w: 66, h: 56 } : { w: 46, h: 60 }
  return { x: b.x - (size.w / 2) * b.s, y: b.y - size.h * b.s, w: size.w * b.s, h: size.h * b.s }
}

function PersonShape({ p }: { p: Person }) {
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.s})`} fill={p.tone}>
      <ellipse cx="0" cy="2" rx="38" ry="7" fill="#000" opacity="0.35" />
      <circle cx="0" cy="-164" r="17" />
      <rect x="-25" y="-145" width="50" height="78" rx="15" />
      <rect x="-35" y="-140" width="12" height="64" rx="6" />
      <rect x="23" y="-140" width="12" height="64" rx="6" />
      <rect x="-20" y="-76" width="17" height="76" rx="7" />
      <rect x="3" y="-76" width="17" height="76" rx="7" />
    </g>
  )
}

function BagShape({ b }: { b: Bag }) {
  return (
    <g transform={`translate(${b.x} ${b.y}) scale(${b.s})`}>
      <ellipse cx="0" cy="2" rx="34" ry="6" fill="#000" opacity="0.35" />
      {b.kind === 'backpack' && (
        <g>
          <path d="M-12 -56c0-8 24-8 24 0" fill="none" stroke="#3d4a2f" strokeWidth="5" />
          <rect x="-21" y="-56" width="42" height="56" rx="13" fill="#4f5e3c" />
          <rect x="-14" y="-28" width="28" height="20" rx="6" fill="#3d4a2f" />
        </g>
      )}
      {b.kind === 'suitcase' && (
        <g>
          <path d="M-10 -86v-12h20v12" fill="none" stroke="#6b4f35" strokeWidth="5" />
          <rect x="-28" y="-86" width="56" height="82" rx="8" fill="#8a6a46" />
          <path d="M-14 -80v70M0 -80v70M14 -80v70" stroke="#6b4f35" strokeWidth="3" />
          <circle cx="-18" cy="-1" r="4" fill="#222" />
          <circle cx="18" cy="-1" r="4" fill="#222" />
        </g>
      )}
      {b.kind === 'box' && (
        <g>
          <rect x="-31" y="-54" width="62" height="54" rx="3" fill="#a8885c" />
          <path d="M-31 -40h62" stroke="#8a6c44" strokeWidth="3" />
          <path d="M0 -54v14" stroke="#d9c39b" strokeWidth="6" />
        </g>
      )}
    </g>
  )
}

type BoxProps = {
  box: { x: number; y: number; w: number; h: number }
  color: string
  label: string
  strong?: boolean
}

function DetectionBox({ box, color, label, strong }: BoxProps) {
  const labelWidth = label.length * 10.4 + 18
  const labelY = box.y - 30
  return (
    <g>
      <rect
        x={box.x}
        y={box.y}
        width={box.w}
        height={box.h}
        fill={strong ? `${color}1f` : 'none'}
        stroke={color}
        strokeWidth={strong ? 4 : 3}
        rx="3"
      />
      <rect x={box.x - 1.5} y={labelY} width={labelWidth} height="28" fill={color} rx="3" />
      <text
        x={box.x + 8}
        y={labelY + 19.5}
        fill="#10140e"
        style={{ font: `700 17px ${MONO}` }}
      >
        {label}
      </text>
    </g>
  )
}

export function FeedScene({ variant, className }: { variant: FeedVariant; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (name: string) => `${name}-${uid}`

  const people = variant === 'alert' ? alertCrowd : crowd
  const objects = variant === 'alert' ? alertBags : bags
  // Draw back-to-front so nearer figures overlap farther ones.
  const drawables = [
    ...people.map((p) => ({ y: p.y, el: <PersonShape key={`p${p.id}`} p={p} /> })),
    ...objects.map((b) => ({ y: b.y + 1, el: <BagShape key={`b${b.id}`} b={b} /> })),
  ].sort((a, b) => a.y - b.y)

  const timestamp = variant === 'overview' ? '14:32:07' : variant === 'tracking' ? '14:32:19' : '14:33:06'

  return (
    <svg
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label={
        variant === 'alert'
          ? 'Camera frame with an unattended suitcase flagged by GuardianGaze'
          : variant === 'tracking'
            ? 'Camera frame with people and bags tracked by GuardianGaze'
            : 'Wide camera view of a busy concourse'
      }
    >
      <defs>
        <linearGradient id={id('wall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#273021" />
          <stop offset="1" stopColor="#161c13" />
        </linearGradient>
        <linearGradient id={id('floor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4433" />
          <stop offset="1" stopColor="#1a2016" />
        </linearGradient>
        <linearGradient id={id('pillar')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2b3424" />
          <stop offset="0.5" stopColor="#3b4632" />
          <stop offset="1" stopColor="#232b1e" />
        </linearGradient>
        <radialGradient id={id('glow')} cx="0.5" cy="0" r="0.6">
          <stop offset="0" stopColor="#f4f6f0" stopOpacity="0.22" />
          <stop offset="1" stopColor="#f4f6f0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('vignette')} cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.65" />
        </radialGradient>
        <pattern id={id('scan')} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill="#fff" opacity="0.035" />
        </pattern>
      </defs>

      {/* architecture */}
      <rect width="1600" height="540" fill={`url(#${id('wall')})`} />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          <rect x={70 + i * 190} y="120" width="150" height="300" fill="#1d2519" />
          <rect x={70 + i * 190} y="120" width="150" height="300" fill={`url(#${id('glow')})`} />
          <rect x={70 + i * 190} y="120" width="150" height="10" fill="#3b4632" />
        </g>
      ))}
      <rect x="0" y="40" width="1600" height="26" fill="#11160f" />
      {Array.from({ length: 6 }, (_, i) => (
        <ellipse key={i} cx={160 + i * 260} cy="80" rx="70" ry="10" fill="#f4f6f0" opacity="0.5" />
      ))}
      <rect x="610" y="170" width="380" height="70" rx="6" fill="#11160f" />
      <text x="800" y="216" textAnchor="middle" fill={SAGE} style={{ font: `600 30px ${MONO}`, letterSpacing: '6px' }}>
        GATES 12–18 →
      </text>

      <polygon points="0,540 1600,540 1600,1000 0,1000" fill={`url(#${id('floor')})`} />
      {Array.from({ length: 17 }, (_, i) => {
        const x = -800 + i * 200
        return <line key={i} x1={800 + (x - 800) * 0.2} y1="540" x2={x} y2="1000" stroke="#fff" opacity="0.05" strokeWidth="2" />
      })}
      {[580, 640, 720, 820, 950].map((y) => (
        <line key={y} x1="0" y1={y} x2="1600" y2={y} stroke="#fff" opacity="0.04" strokeWidth="2" />
      ))}

      <rect x="250" y="0" width="70" height="770" fill={`url(#${id('pillar')})`} />
      <rect x="1290" y="0" width="64" height="700" fill={`url(#${id('pillar')})`} />

      {/* bench */}
      <rect x="600" y="644" width="300" height="16" rx="6" fill="#4a5842" />
      <rect x="616" y="660" width="10" height="34" fill="#2c3527" />
      <rect x="874" y="660" width="10" height="34" fill="#2c3527" />

      {drawables.map((d) => d.el)}

      {/* detections */}
      {variant === 'tracking' && (
        <g>
          {objects.map((b) => {
            const owner = people.find((p) => p.id === b.owner)
            if (!owner) return null
            const pb = personBox(owner)
            const bb = bagBox(b)
            return (
              <line
                key={`link${b.id}`}
                x1={pb.x + pb.w / 2}
                y1={pb.y + pb.h * 0.55}
                x2={bb.x + bb.w / 2}
                y2={bb.y + bb.h / 2}
                stroke={AMBER}
                strokeWidth="2.5"
                strokeDasharray="6 7"
              />
            )
          })}
          {people.map((p) => (
            <DetectionBox key={`pd${p.id}`} box={personBox(p)} color={SAGE} label={`person #${p.id} 0.9${p.id % 7}`} />
          ))}
          {objects.map((b) => (
            <DetectionBox key={`bd${b.id}`} box={bagBox(b)} color={AMBER} label={`${b.kind} #${b.id}`} />
          ))}
        </g>
      )}

      {variant === 'alert' && (
        <g>
          {people.map((p) => (
            <DetectionBox key={`pd${p.id}`} box={personBox(p)} color={SAGE} label={`person #${p.id}`} />
          ))}
          {objects
            .filter((b) => b.owner)
            .map((b) => (
              <DetectionBox key={`bd${b.id}`} box={bagBox(b)} color={AMBER} label={`${b.kind} #${b.id}`} />
            ))}
          {(() => {
            const suitcase = objects.find((b) => b.id === 3)!
            const box = bagBox(suitcase)
            const cx = box.x + box.w / 2
            const cy = box.y + box.h / 2
            return (
              <g>
                <circle cx={cx} cy={cy} r="78" fill="none" stroke={RED} strokeWidth="2" opacity="0.5" strokeDasharray="4 8" />
                <circle cx={cx} cy={cy} r="110" fill="none" stroke={RED} strokeWidth="1.5" opacity="0.25" />
                <DetectionBox box={box} color={RED} label="suitcase #3 UNATTENDED 00:47" strong />
              </g>
            )
          })()}

          {/* alert toast — kept near the centre so it survives the cropped CTA layout */}
          <g transform="translate(560 120)">
            <rect width="540" height="176" rx="14" fill="#10140e" opacity="0.92" />
            <rect width="540" height="176" rx="14" fill="none" stroke={RED} strokeWidth="2" />
            <rect x="0" y="0" width="8" height="176" rx="4" fill={RED} />
            <text x="34" y="50" fill={RED} style={{ font: `700 22px ${MONO}`, letterSpacing: '2px' }}>
              ▲ ALERT · UNATTENDED OBJECT
            </text>
            <text x="34" y="92" fill="#f4f6f0" style={{ font: `500 22px ${MONO}` }}>
              Suitcase · CAM-02 · Concourse B
            </text>
            <text x="34" y="130" fill="#bac6b3" style={{ font: `400 20px ${MONO}` }}>
              Unattended 00:47 · threshold 00:30
            </text>
            <text x="34" y="160" fill="#8b9d81" style={{ font: `400 17px ${MONO}` }}>
              Owner #15 last seen 00:52 ago
            </text>
          </g>
        </g>
      )}

      {/* camera overlay */}
      <rect width="1600" height="1000" fill={`url(#${id('scan')})`} />
      <rect width="1600" height="1000" fill={`url(#${id('vignette')})`} />
      <g style={{ font: `600 22px ${MONO}` }} fill="#e3eadf">
        <circle cx="52" cy="58" r="9" fill={RED} />
        <text x="72" y="66">CAM-02 · CONCOURSE B</text>
        <text x="1548" y="66" textAnchor="end">
          2026-10-10 {timestamp}
        </text>
        <text x="40" y="962" fill="#bac6b3">
          {variant === 'overview' ? 'LIVE · 1280×720' : 'YOLO + ByteTrack · 24 FPS'}
        </text>
        {variant !== 'overview' && (
          <text x="1560" y="962" textAnchor="end" fill={variant === 'alert' ? RED : SAGE}>
            {variant === 'alert' ? '1 ALERT' : `${people.length} people · ${objects.length} objects`}
          </text>
        )}
      </g>
      <path
        d="M24 110V24h86M1490 24h86v86M1576 890v86h-86M110 976H24v-86"
        fill="none"
        stroke="#f4f6f0"
        strokeOpacity="0.4"
        strokeWidth="3"
      />
    </svg>
  )
}
