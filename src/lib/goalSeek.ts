export type GoalSeekDirection = 'increasing' | 'decreasing' | 'constant' | 'unknown';
export type GoalSeekStatus = 'success' | 'unreachable' | 'constant' | 'invalid_target';

export interface GoalSeekResult {
  status: GoalSeekStatus;
  value: number;
  achieved: number;
  target: number;
  iterations: number;
  direction: GoalSeekDirection;
  low: number;
  high: number;
  lowAchieved: number;
  highAchieved: number;
  tolerance: number;
  message: string;
}

export interface GoalSeekOptions {
  low: number;
  high: number;
  target: number;
  tolerance?: number;
  maxIterations?: number;
  evaluate: (input: number) => number;
}

function makeResult(
  status: GoalSeekStatus,
  value: number,
  achieved: number,
  iterations: number,
  direction: GoalSeekDirection,
  low: number,
  high: number,
  lowAchieved: number,
  highAchieved: number,
  tolerance: number,
  message: string
): GoalSeekResult {
  return {
    status,
    value,
    achieved,
    target: NaN, // filled by caller
    iterations,
    direction,
    low,
    high,
    lowAchieved,
    highAchieved,
    tolerance,
    message,
  };
}

/**
 * Pure, direction-aware binary-search solver.
 *
 * Evaluates both endpoints to determine whether the relationship is
 * increasing, decreasing, or constant, then runs a 30+ iteration
 * bisection that respects the discovered direction.  Returns rich
 * metadata so callers can decide whether a "success" banner is
 * warranted.
 */
export function goalSeek(options: GoalSeekOptions): GoalSeekResult {
  const {
    low,
    high,
    target,
    evaluate,
    tolerance = 0.001,
    maxIterations = 30,
  } = options;

  if (!isFinite(target)) {
    return {
      ...makeResult(
        'invalid_target',
        NaN,
        NaN,
        0,
        'unknown',
        low,
        high,
        NaN,
        NaN,
        tolerance,
        'Target value is not a valid number.'
      ),
      target,
    };
  }

  let lowVal: number;
  let highVal: number;
  try {
    lowVal = evaluate(low);
    highVal = evaluate(high);
  } catch (err) {
    return {
      ...makeResult(
        'invalid_target',
        NaN,
        NaN,
        0,
        'unknown',
        low,
        high,
        NaN,
        NaN,
        tolerance,
        `Evaluation failed at bounds: ${err instanceof Error ? err.message : String(err)}`
      ),
      target,
    };
  }

  if (!isFinite(lowVal) || !isFinite(highVal)) {
    return {
      ...makeResult(
        'invalid_target',
        NaN,
        NaN,
        0,
        'unknown',
        low,
        high,
        lowVal,
        highVal,
        tolerance,
        'Evaluation produced non-finite values at bounds.'
      ),
      target,
    };
  }

  const endpointDiff = Math.abs(highVal - lowVal);
  if (endpointDiff <= tolerance) {
    return {
      ...makeResult(
        'constant',
        low,
        lowVal,
        0,
        'constant',
        low,
        high,
        lowVal,
        highVal,
        tolerance,
        'Input does not affect this metric within the evaluated range.'
      ),
      target,
    };
  }

  const direction: GoalSeekDirection = highVal > lowVal ? 'increasing' : 'decreasing';
  const minAchieved = Math.min(lowVal, highVal);
  const maxAchieved = Math.max(lowVal, highVal);

  if (target < minAchieved - tolerance || target > maxAchieved + tolerance) {
    const lowDiff = Math.abs(lowVal - target);
    const highDiff = Math.abs(highVal - target);
    const bestValue = lowDiff <= highDiff ? low : high;
    const bestAchieved = lowDiff <= highDiff ? lowVal : highVal;
    return {
      ...makeResult(
        'unreachable',
        bestValue,
        bestAchieved,
        0,
        direction,
        low,
        high,
        lowVal,
        highVal,
        tolerance,
        `Target is outside the achievable range [${minAchieved.toFixed(4)}, ${maxAchieved.toFixed(4)}]. Closest achieved: ${bestAchieved.toFixed(4)}.`
      ),
      target,
    };
  }

  // Direction-aware binary search
  let lo = low;
  let hi = high;
  let bestValue = low;
  let bestAchieved = lowVal;
  let bestDiff = Math.abs(lowVal - target);

  const highEndpointDiff = Math.abs(highVal - target);
  if (highEndpointDiff < bestDiff) {
    bestDiff = highEndpointDiff;
    bestValue = high;
    bestAchieved = highVal;
  }

  let iterations = 0;
  for (let i = 0; i < maxIterations; i++) {
    iterations++;
    const mid = (lo + hi) / 2;
    let achieved: number;
    try {
      achieved = evaluate(mid);
    } catch {
      break;
    }

    if (!isFinite(achieved)) {
      break;
    }

    const diff = Math.abs(achieved - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestValue = mid;
      bestAchieved = achieved;
    }

    if (diff <= tolerance) {
      break;
    }

    if (direction === 'increasing') {
      if (achieved > target) {
        hi = mid;
      } else {
        lo = mid;
      }
    } else {
      // decreasing
      if (achieved > target) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
  }

  const isSuccess = bestDiff <= tolerance;

  return {
    ...makeResult(
      isSuccess ? 'success' : 'unreachable',
      bestValue,
      bestAchieved,
      iterations,
      direction,
      low,
      high,
      lowVal,
      highVal,
      tolerance,
      isSuccess
        ? 'Solution found within tolerance.'
        : `Target not reached within tolerance (${tolerance}). Closest achieved: ${bestAchieved.toFixed(6)} (difference: ${bestDiff.toFixed(6)}).`
    ),
    target,
  };
}
