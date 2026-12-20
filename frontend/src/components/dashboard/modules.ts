import {
  Bell,
  ChartBar,
  Gear,
  MapPin,
  SquaresFour,
  UsersThree,
  VideoCamera,
  type Icon,
} from '@phosphor-icons/react'
import type { Role } from '../../lib/auth'

export type DashModule = {
  path: string
  label: string
  icon: Icon
  summary: string
  end?: boolean
  /** Who can see this section. */
  roles: Role[]
}

/** Console sections, in sidebar order. `path` is relative to `/:username/dashboard`. */
export const dashModules: DashModule[] = [
  {
    path: '',
    roles: ['admin', 'officer'],
    label: 'Overview',
    icon: SquaresFour,
    summary: 'Your GuardianGaze console hub.',
    end: true,
  },
  {
    path: 'live-monitoring',
    roles: ['admin', 'officer'],
    label: 'Live Monitoring',
    icon: VideoCamera,
    summary: 'Camera and video feeds with detection and tracking overlays.',
  },
  {
    path: 'alerts',
    roles: ['admin', 'officer'],
    label: 'Alerts',
    icon: Bell,
    summary: 'Real-time abandoned-object alerts and the investigation workflow.',
  },
  {
    path: 'cameras',
    roles: ['admin'],
    label: 'Cameras / Locations',
    icon: MapPin,
    summary: 'Manage camera sources, locations, and abandonment thresholds.',
  },
  {
    path: 'reports',
    roles: ['admin', 'officer'],
    label: 'Reports',
    icon: ChartBar,
    summary: 'Incident history, false-alarm rates, and response-time charts.',
  },
  {
    path: 'users',
    roles: ['admin'],
    label: 'Users',
    icon: UsersThree,
    summary: 'Create security officer accounts and manage who can sign in.',
  },
  {
    path: 'settings',
    roles: ['admin'],
    label: 'Settings',
    icon: Gear,
    summary: 'Account and system preferences.',
  },
]

/** The sections a given role may see. */
export function modulesForRole(role: Role | undefined): DashModule[] {
  return dashModules.filter((m) => !!role && m.roles.includes(role))
}
