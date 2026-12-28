import { describe, expect, it } from 'vitest'
import type { Diagnosis } from './api'
import { AREAS, type AreaId } from './areas'
import { getVerdict, totalCost, type Results } from './verdict'

function finding(changes: Partial<Diagnosis> = {}): Diagnosis {
  return {
    identified: 'Part',
    confidence: 'high',
    urgency: 'green',
    score: 9,
    explanation: '',
    cost_low_usd: 0,
    cost_high_usd: 0,
    next_step: '',
    structural_or_flood: false,
    ...changes,
  }
}

const red = finding({ urgency: 'red', score: 2 })
const yellow = finding({ urgency: 'yellow', score: 5 })
const unknown = finding({
  urgency: 'unknown',
  score: null,
  cost_low_usd: null,
  cost_high_usd: null,
})

/** All eight areas green, except the ones given. */
function allGreenExcept(changes: Results = {}): Results {
  const green = Object.fromEntries(AREAS.map(({ id }) => [id, finding()])) as Record<
    AreaId,
    Diagnosis
  >
  return { ...green, ...changes }
}

const verdict = (results: Results, price: number | null = 10_000) =>
  getVerdict(results, price).verdict

describe('walk away', () => {
  it('when a red finding is structural or flood damage, even without a price', () => {
    expect(verdict({ underbody: { ...red, structural_or_flood: true } }, null)).toBe('walk_away')
  })

  it('not when the structural finding is only yellow', () => {
    expect(verdict({ underbody: { ...yellow, structural_or_flood: true } })).toBe('negotiate')
  })

  it('when the repair midpoint is over 20% of the price', () => {
    const tires = { ...yellow, cost_low_usd: 1000, cost_high_usd: 3002 }
    expect(verdict({ tires })).toBe('walk_away')
  })

  it('not at exactly 20%', () => {
    const tires = { ...yellow, cost_low_usd: 1000, cost_high_usd: 3000 }
    expect(verdict({ tires })).toBe('negotiate')
  })

  it('adds up costs across areas', () => {
    const cost = { ...yellow, cost_low_usd: 1100, cost_high_usd: 1100 }
    expect(verdict({ tires: cost })).toBe('negotiate')
    expect(verdict({ tires: cost, brakes: cost })).toBe('walk_away')
  })

  it('skips the cost test without a price', () => {
    const tires = { ...yellow, cost_low_usd: 9000, cost_high_usd: 9000 }
    expect(verdict({ tires }, null)).toBe('negotiate')
  })
})

describe('negotiate', () => {
  it.each([
    ['red', red],
    ['yellow', yellow],
  ])('on any %s finding', (_, tires) => {
    expect(verdict(allGreenExcept({ tires }))).toBe('negotiate')
  })

  it('comes before incomplete', () => {
    expect(verdict({ tires: yellow, brakes: unknown })).toBe('negotiate')
  })
})

describe('incomplete', () => {
  it('when nothing is scanned', () => {
    expect(verdict({})).toBe('incomplete')
  })

  it('when one area is not scanned', () => {
    expect(verdict(allGreenExcept({ fluids: undefined }))).toBe('incomplete')
  })

  it('when one area is unknown', () => {
    expect(verdict(allGreenExcept({ fluids: unknown }))).toBe('incomplete')
  })
})

describe('buy', () => {
  it('only when all eight areas are green', () => {
    expect(verdict(allGreenExcept())).toBe('buy')
    expect(verdict(allGreenExcept(), null)).toBe('buy')
  })
})

describe('total cost', () => {
  it('adds the ranges and leaves out areas without an estimate', () => {
    const results = {
      tires: { ...yellow, cost_low_usd: 100, cost_high_usd: 300 },
      brakes: { ...red, cost_low_usd: 200, cost_high_usd: 500 },
      fluids: unknown,
    }
    expect(totalCost(results)).toEqual({ low: 300, high: 800, estimates: 2 })
  })
})
