import { createRequire } from 'node:module'

const load = createRequire(import.meta.url)
const routing = load('../src/shared/agency-routing.json')
const hotlines = load('../src/shared/egypt-hotlines.json')
export function getAgency(id) {
  return typeof id === 'string' && Object.hasOwn(routing, id) ? routing[id] : null
}

// دليل الجهات للاختيار منه (رقم الطلب، رقم الهوية، الجهة المسؤولة)
export function agencyList() {
  return Object.entries(routing).map(([id, agency]) => ({ id, name: agency.name, sector: agency.sector }))
}

// Do not accept a client-provided queue. Account scope is assigned on the server.
export function canWorkReport(user, report) {
  if (user.role !== 'staff') return false
  if (user.agencyId != null) return !!getAgency(user.agencyId) && report.agencyId === user.agencyId
  return report.agencyId == null && report.sector === user.sector
}

// The old emergency quick dial is a curated subset of the same reviewed source.
const quickDial = load('../src/shared/emergency-shortcuts.json')
export const emergencyContacts = quickDial.flatMap((shortcut) =>
  hotlines.filter((line) => line.service_id === shortcut.serviceId && line.app_status === 'published' && /^\d{3,11}$/.test(line.number))
    .map(({ number }) => ({ ...shortcut, number })))
