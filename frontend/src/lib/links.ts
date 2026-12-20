/** The login page and the dashboard always open in a new browser tab. */
export function opensInNewTab(to: string) {
  return to === '/login' || /^\/[^/]+\/dashboard(\/|$)/.test(to)
}

export function newTabProps(to: string) {
  return opensInNewTab(to) ? { target: '_blank', rel: 'noopener noreferrer' } : {}
}
