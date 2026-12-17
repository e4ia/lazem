import { createRequire } from 'node:module'

const load = createRequire(import.meta.url)
export const ECONOMY = load('../src/shared/economy.json')
export const QUALITY_REASONS = load('../src/shared/quality.json')
export const WARNING_LADDER = load('../src/shared/warning-ladder.json')
export const DEMO_IDENTITIES = load('../src/shared/demo-identities.json')
export const COUNTRY_CODES = new Set(load('../src/shared/country-codes.json'))
export const CASE_RULES = load('../src/shared/case-rules.json')
export const DEMO_MODE = process.env.DEMO_LOGIN === '1' && process.env.NODE_ENV !== 'production'
const FIXTURE_IDS = new Set(Object.values(DEMO_IDENTITIES).map(({ id }) => id))
export const isDemoAccount = (user) => user.demoFixture === true || FIXTURE_IDS.has(user.id)
