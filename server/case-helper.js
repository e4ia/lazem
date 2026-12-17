import { CASE_RULES, ECONOMY } from './shared.js'

// Optional future model adapter. It may only select approved guidance after input/privacy review.
// It must never set the authoritative verdict, reward or exemption. No external request is made today.
function modelGuidance(_apiKey, _sector, _answerIds) {
  return null
}

export function assessCase(sector, severity, answers) {
  if (!Object.hasOwn(CASE_RULES, sector) || !Array.isArray(answers) || answers.length < 1 || answers.length > 2) return null
  const root = answers[0]
  const followup = answers[1]
  const valid = (a, choices) => a && typeof a === 'object' && choices.includes(a.id) &&
    (a.id !== 'other' || (typeof a.text === 'string' && a.text.trim().length >= 3 && a.text.trim().length <= 250))
  if (!valid(root, ['simple', 'official', 'other'])) return null
  if (root.id === 'simple' ? !valid(followup, ['safe', 'unsafe', 'other']) : answers.length !== 1) return null

  const self = severity !== 'high' && root.id === 'simple' && followup?.id === 'safe'
  // Unclear or risky situations are referred to staff, not auto-approved. A reward is only earned after resolution.
  const key = process.env.REPORT_HELPER_API_KEY
  const steps = self ? ((key && modelGuidance(key, sector, answers.map((a) => a.id)) || CASE_RULES[sector].steps)) : []
  const points = ECONOMY.report[severity]
  if (!Number.isInteger(points)) return null
  const { numerator, denominator } = ECONOMY.officialShare
  return { verdict: self ? 'self' : 'official', steps, points: self ? points : (points * numerator) / denominator }
}
