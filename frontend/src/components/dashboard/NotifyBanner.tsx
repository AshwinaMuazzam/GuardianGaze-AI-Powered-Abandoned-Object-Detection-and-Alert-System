import { BellRinging } from '@phosphor-icons/react'
import { useState } from 'react'
import { notificationPermission, requestNotificationPermission } from '../../lib/notifications'

/** Asks for notification permission once, with a button (browsers want a user gesture). */
export function NotifyBanner() {
  const [permission, setPermission] = useState(notificationPermission)

  if (permission !== 'default') return null

  return (
    <div className="gg-dash__banner" role="status">
      <span className="gg-chip">
        <BellRinging />
      </span>
      <p>
        Turn on desktop alerts to be notified the moment a bag is left unattended — even when
        this tab is in the background.
      </p>
      <button
        type="button"
        className="gg-dash__btn gg-dash__btn--primary"
        onClick={async () => setPermission(await requestNotificationPermission())}
      >
        Enable alerts
      </button>
    </div>
  )
}
