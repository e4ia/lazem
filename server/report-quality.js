import { QUALITY_REASONS, WARNING_LADDER } from './shared.js'

const DAY_MS = 86_400_000

export function nextQualityThreshold(count) {
  return WARNING_LADDER.find((step) => step.count > count) ?? null
}

export function activeRestriction(user, now = Date.now()) {
  const until = user.reportRestriction?.until
  if (!until || Date.parse(until) <= now) return null
  return { ...user.reportRestriction, count: user.qualityWarningCount, next: nextQualityThreshold(user.qualityWarningCount) }
}

function addCalendarMonths(now, months) {
  const target = new Date(now)
  const day = target.getUTCDate()
  target.setUTCDate(1)
  target.setUTCMonth(target.getUTCMonth() + months)
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(day, last))
  return target
}

export function qualityAction(owner, reason, guidance, now = Date.now()) {
  if (typeof reason !== 'string' || !Object.hasOwn(QUALITY_REASONS, reason)) return null
  const rule = QUALITY_REASONS[reason]
  const count = (owner.qualityWarningCount ?? 0) + 1
  const step = WARNING_LADDER.find((item) => item.count === count)
  const deducted = Math.floor(Math.max(0, owner.points) * (step?.percent ?? 0) * 4 / 100) / 4
  const end = step?.days ? new Date(now + step.days * DAY_MS) : step?.months ? addCalendarMonths(now, step.months) : null
  return {
    reason, label: rule.label, guidance, steps: rule.steps,
    count, deducted, until: end?.toISOString() ?? null,
    title: step?.title ?? 'تحذير إضافي',
    summary: step?.summary ?? 'تحذير اتسجل من غير خصم جديد أو منع دخول.',
    complaintReview: !!step?.complaintReview,
  }
}
