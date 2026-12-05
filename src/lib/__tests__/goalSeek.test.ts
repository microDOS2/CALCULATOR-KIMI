import { describe, it, expect } from 'vitest'
import { goalSeek } from '../goalSeek'
import { calculate } from '../calculator'
import { createDefaultState } from '@/hooks/useCalculator'
import type { CalculatorState } from '@/types/calculator'

describe('goalSeek', () => {
  it('finds solution for an increasing relationship', () => {
    const result = goalSeek({
      low: 0,
      high: 100,
      target: 75,
      evaluate: (x) => 2 * x + 10,
      tolerance: 0.001,
      maxIterations: 30,
    })

    expect(result.status).toBe('success')
    expect(result.direction).toBe('increasing')
    expect(result.value).toBeCloseTo(32.5, 3)
    expect(result.achieved).toBeCloseTo(75, 2)
    expect(result.iterations).toBeGreaterThan(0)
    expect(result.iterations).toBeLessThanOrEqual(30)
  })

  it('finds solution for a decreasing relationship', () => {
    const result = goalSeek({
      low: 0,
      high: 100,
      target: 20,
      evaluate: (x) => 100 - 3 * x,
      tolerance: 0.001,
      maxIterations: 30,
    })

    expect(result.status).toBe('success')
    expect(result.direction).toBe('decreasing')
    expect(result.value).toBeCloseTo(80 / 3, 3)
    expect(result.achieved).toBeCloseTo(20, 3)
    expect(result.iterations).toBeGreaterThan(0)
    expect(result.iterations).toBeLessThanOrEqual(30)
  })

  it('reports unreachable when target is outside endpoint range', () => {
    const result = goalSeek({
      low: 0,
      high: 20,
      target: 100,
      evaluate: (x) => 2 * x + 10,
      tolerance: 0.001,
      maxIterations: 30,
    })

    expect(result.status).toBe('unreachable')
    expect(result.direction).toBe('increasing')
    expect(result.lowAchieved).toBeCloseTo(10, 3)
    expect(result.highAchieved).toBeCloseTo(50, 3)
    expect(result.value).toBe(20) // closest endpoint
    expect(result.achieved).toBeCloseTo(50, 3)
    expect(result.iterations).toBe(0)
    expect(result.message).toContain('outside the achievable range')
  })

  it('reports constant when input does not affect output', () => {
    const result = goalSeek({
      low: 0,
      high: 100,
      target: 50,
      evaluate: () => 42,
      tolerance: 0.001,
      maxIterations: 30,
    })

    expect(result.status).toBe('constant')
    expect(result.direction).toBe('constant')
    expect(result.achieved).toBe(42)
    expect(result.iterations).toBe(0)
    expect(result.message).toContain('does not affect')
  })

  it('reports invalid_target for NaN target', () => {
    const result = goalSeek({
      low: 0,
      high: 100,
      target: NaN,
      evaluate: (x) => x * 2,
      tolerance: 0.001,
      maxIterations: 30,
    })

    expect(result.status).toBe('invalid_target')
    expect(result.direction).toBe('unknown')
    expect(result.iterations).toBe(0)
    expect(result.message).toContain('not a valid number')
  })

  it('reports invalid_target for Infinity target', () => {
    const result = goalSeek({
      low: 0,
      high: 100,
      target: Infinity,
      evaluate: (x) => x * 2,
      tolerance: 0.001,
      maxIterations: 30,
    })

    expect(result.status).toBe('invalid_target')
    expect(result.direction).toBe('unknown')
    expect(result.iterations).toBe(0)
  })

  it('uses at least 30 iterations when tolerance is very tight', () => {
    const result = goalSeek({
      low: 0,
      high: 1,
      target: 0.333333,
      evaluate: (x) => x,
      tolerance: 1e-12,
      maxIterations: 40,
    })

    expect(result.status).toBe('success')
    expect(result.iterations).toBeGreaterThanOrEqual(30)
  })

  it('stops early when tolerance is met before maxIterations', () => {
    const result = goalSeek({
      low: 0,
      high: 100,
      target: 50,
      evaluate: (x) => x,
      tolerance: 0.1,
      maxIterations: 30,
    })

    expect(result.status).toBe('success')
    expect(result.iterations).toBeLessThan(30)
    expect(result.achieved).toBeCloseTo(50, 1)
  })

  it('handles decreasing relationship where target is near low bound', () => {
    const result = goalSeek({
      low: 0,
      high: 100,
      target: 95,
      evaluate: (x) => 100 - x,
      tolerance: 0.001,
      maxIterations: 30,
    })

    expect(result.status).toBe('success')
    expect(result.value).toBeCloseTo(5, 3)
    expect(result.achieved).toBeCloseTo(95, 3)
  })

  it('handles unreachable for decreasing relationship', () => {
    const result = goalSeek({
      low: 0,
      high: 10,
      target: 5,
      evaluate: (x) => 100 - x,
      tolerance: 0.001,
      maxIterations: 30,
    })

    expect(result.status).toBe('unreachable')
    expect(result.direction).toBe('decreasing')
    expect(result.lowAchieved).toBeCloseTo(100, 3)
    expect(result.highAchieved).toBeCloseTo(90, 3)
    expect(result.message).toContain('outside')
  })

  // ── Live regression with actual calculator ──
  it('regression: default model, totalGP = -50 via ingredientCost multiplier', () => {
    const base = createDefaultState()
    const state: CalculatorState = {
      ...base,
      includeR: true,
      includeW: false,
      includeD: false,
      skus: base.skus.map((s) => ({ ...s, retailPrice: 57.5 })),
    }

    const evaluate = (multiplier: number) => {
      const testState: CalculatorState = {
        ...state,
        ingredients: state.ingredients.map((ing) => ({
          ...ing,
          costPerMg: ing.costPerMg * multiplier,
          moqTiers: ing.moqTiers.map((t) => ({ ...t, costPerMg: t.costPerMg * multiplier })),
        })),
      }
      const result = calculate(testState)
      return result.retail.gp + result.wholesale.gp + result.distributor.gp
    }

    const result = goalSeek({
      low: 0.1,
      high: 5,
      target: -50,
      evaluate,
      tolerance: 0.001,
      maxIterations: 30,
    })

    expect(result.status).toBe('success')
    expect(result.direction).toBe('decreasing')
    expect(result.value).toBeCloseTo(3.69135, 2)
    expect(result.achieved).toBeCloseTo(-50, 2)
  })
})
