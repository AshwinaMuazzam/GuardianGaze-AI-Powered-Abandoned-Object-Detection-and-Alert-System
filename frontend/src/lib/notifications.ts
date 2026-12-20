/** Browser / OS notification helpers for abandoned-object alerts. */

import { cameraLabel, type AbandonedAlert } from './api'

const SEEN_KEY = 'guardiangaze_alerts_seen'
const SEEN_LIMIT = 100

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  return notificationsSupported() ? Notification.permission : 'unsupported'
}

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported' as const
  return Notification.requestPermission()
}

/**
 * Claims an alert for this tab. Every open tab receives the same event, so the first
 * tab to record its id shows the OS notification; the shared `tag` also makes the
 * browser replace (not stack) a duplicate if two tabs race.
 */
export function claimAlert(id: string) {
  try {
    const seen: string[] = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')
    if (seen.includes(id)) return false
    seen.push(id)
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-SEEN_LIMIT)))
    return true
  } catch {
    return true
  }
}

export function describeAlert(alert: AbandonedAlert) {
  const label = cameraLabel(alert.camera_id)
  const object = alert.object_label.charAt(0).toUpperCase() + alert.object_label.slice(1)
  const time = new Date(alert.timestamp).toLocaleTimeString()
  return {
    title: `${alert.test ? '[Test] ' : ''}Abandoned ${alert.object_label} detected`,
    body: `${object} left unattended on ${label} (${alert.camera_name}) at ${time}.`,
    label,
  }
}

export function showAlertNotification(alert: AbandonedAlert, livePath: string | null) {
  if (notificationPermission() !== 'granted') return
  const { title, body } = describeAlert(alert)
  try {
    const notification = new Notification(title, {
      body,
      tag: `guardiangaze-${alert.id}`,
      icon: '/favicon.svg',
      requireInteraction: true,
    })
    notification.onclick = () => {
      window.focus()
      if (livePath) window.open(livePath, '_blank', 'noopener,noreferrer')
      notification.close()
    }
  } catch {
    // Some mobile browsers only allow notifications from a service worker.
  }
}
