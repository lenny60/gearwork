// Drift: how far a gear train wanders from the true cycle.

export const TROPICAL_YEAR_DAYS = 365.24219;

/**
 * @typedef {{
 *   exact: boolean,
 *   relativeError: number,
 *   daysPerDayOfError: number,
 *   yearsPerDayOfError: number,
 *   direction: 'fast' | 'slow' | 'exact',
 *   text: string
 * }} DriftReport
 */

/**
 * Plain-words drift for gear ratio r against true ratio R.
 * After `daysPerDayOfError` days of elapsed time the dial is off by one day.
 * @param {number} R true ratio (target turns per crank turn)
 * @param {number} r gear ratio
 * @returns {DriftReport}
 */
export function driftReport(R, r) {
  if (!(R > 0) || !(r > 0) || !Number.isFinite(R) || !Number.isFinite(r)) {
    throw new RangeError('Ratios must be positive finite numbers.');
  }
  const relativeError = Math.abs(r / R - 1);
  if (relativeError < 1e-15) {
    return {
      exact: true,
      relativeError: 0,
      daysPerDayOfError: Infinity,
      yearsPerDayOfError: Infinity,
      direction: 'exact',
      text: 'No drift: this train is exact.',
    };
  }
  const daysPerDayOfError = 1 / relativeError;
  const yearsPerDayOfError = daysPerDayOfError / TROPICAL_YEAR_DAYS;
  const direction = r > R ? 'fast' : 'slow';
  return {
    exact: false,
    relativeError,
    daysPerDayOfError,
    yearsPerDayOfError,
    direction,
    text: `Off by 1 day every ${formatDuration(daysPerDayOfError)} (runs ${direction}).`,
  };
}

/**
 * Signed error in days after `elapsedDays` (positive = dial ahead).
 * @param {number} elapsedDays
 * @param {number} R
 * @param {number} r
 */
export function accumulatedErrorDays(elapsedDays, R, r) {
  return elapsedDays * (r / R - 1);
}

/**
 * Human-readable duration from a number of days.
 * @param {number} days
 */
export function formatDuration(days) {
  if (!Number.isFinite(days)) return 'forever';
  const years = days / TROPICAL_YEAR_DAYS;
  if (years >= 1e9) return `${(years / 1e9).toPrecision(3)} billion years`;
  if (years >= 1e6) return `${(years / 1e6).toPrecision(3)} million years`;
  if (years >= 1e4) return `${Math.round(years).toLocaleString('en-US')} years`;
  if (years >= 1) return `${years.toPrecision(4).replace(/\.?0+$/, '')} years`;
  if (days >= 1) return `${days.toPrecision(3).replace(/\.?0+$/, '')} days`;
  return `${(days * 24).toPrecision(3).replace(/\.?0+$/, '')} hours`;
}
