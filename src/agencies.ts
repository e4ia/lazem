import routing from './shared/agency-routing.json'
import hotlines from './shared/egypt-hotlines.json'
import { SECTORS, type SectorId } from './data'

export const AGENCY_CATEGORIES = ['طوارئ', 'شكاوى', 'استفسارات'] as const
export type AgencySector = SectorId | 'agency'
type RawHotline = (typeof hotlines)[number]
export type Hotline = RawHotline & { rowId: string; agencyId: string }
export type Agency = { id: string; name: string; sector: AgencySector; numbers: Hotline[] }

const byService = new Map<string, Hotline[]>()
const agencyByService = new Map(Object.entries(routing).flatMap(([agencyId, agency]) => agency.services.map((serviceId) => [serviceId, agencyId] as const)))
export const HOTLINES = hotlines.map((line): Hotline => {
  const variants = byService.get(line.service_id) ?? []
  const row = { ...line, rowId: `${line.service_id}:${variants.length + 1}`, agencyId: agencyByService.get(line.service_id)! }
  variants.push(row)
  byService.set(line.service_id, variants)
  return row
})
export const AGENCIES: Agency[] = Object.entries(routing).map(([id, agency]) => ({
  id, name: agency.name, sector: agency.sector as AgencySector, numbers: agency.services.flatMap((serviceId) => byService.get(serviceId) ?? []),
}))
const byAgency = new Map(AGENCIES.map((agency) => [agency.id, agency]))
export const getAgency = (id: string | null | undefined) => id ? byAgency.get(id) : undefined
export const sectorLabel = (sector: AgencySector) => SECTORS.find((item) => item.id === sector)?.name ?? 'جهات حكومية أخرى'
export const callable = (line: Hotline) => ['published', 'published_with_scope'].includes(line.app_status) && /^\d{3,11}$/.test(line.number)
