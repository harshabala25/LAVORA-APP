import type { Diagnosis } from './api'
import { AREAS, type AreaId } from './areas'

export type Results = Partial<Record<AreaId, Diagnosis>>
export type Verdict = 'walk_away' | 'negotiate' | 'incomplete' | 'buy'

const MAX_REPAIR_SHARE = 0.2

function scannedFindings(results: Results): Diagnosis[] {
  return AREAS.flatMap(({ id }) => results[id] ?? [])
}

export function totalCost(results: Results) {
  let low = 0
  let high = 0
  let estimates = 0
  for (const { cost_low_usd, cost_high_usd } of scannedFindings(results)) {
    if (cost_low_usd === null || cost_high_usd === null) continue
    low += cost_low_usd
    high += cost_high_usd
    estimates += 1
  }
  return { low, high, estimates }
}

/** Rules are checked in order and the first match wins. */
export function getVerdict(
  results: Results,
  askingPrice: number | null,
): { verdict: Verdict; reason: string } {
  const findings = scannedFindings(results)

  if (findings.some((f) => f.urgency === 'red' && f.structural_or_flood)) {
    return {
      verdict: 'walk_away',
      reason: 'A photo shows possible frame damage, structural rust or flood damage.',
    }
  }
  const { low, high } = totalCost(results)
  if (askingPrice !== null && (low + high) / 2 > askingPrice * MAX_REPAIR_SHARE) {
    return {
      verdict: 'walk_away',
      reason: 'Estimated repairs come to more than 20% of the asking price.',
    }
  }
  if (findings.some((f) => f.urgency === 'red' || f.urgency === 'yellow')) {
    return {
      verdict: 'negotiate',
      reason: 'Some areas need attention. Use them to negotiate the price.',
    }
  }
  if (AREAS.some(({ id }) => !results[id] || results[id].urgency === 'unknown')) {
    return {
      verdict: 'incomplete',
      reason: 'Some areas are not scanned or need a clearer photo.',
    }
  }
  return {
    verdict: 'buy',
    reason: 'Nothing concerning is visible in the photos of all eight areas.',
  }
}
