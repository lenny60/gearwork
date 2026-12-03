// Gear-train solver: turn a target ratio into tooth counts.
import { bestApproximations, reduce } from './contfrac.js';

/**
 * @typedef {{ driver: number, driven: number }} Stage
 * @typedef {{
 *   p: number, q: number,
 *   ratio: number,
 *   error: number,
 *   relativeError: number,
 *   stages: Stage[],
 *   totalTeeth: number,
 *   fromConvergent: boolean
 * }} Train
 * @typedef {{ minTeeth?: number, maxTeeth?: number, maxStages?: number, maxResults?: number, maxCycle?: number }} SolveOptions
 * maxCycle: largest allowed q, i.e. the train must repeat within this many crank turns
 * (the Antikythera mechanism's calendar works on a 19-year cycle).
 */

export const DEFAULT_LIMITS = Object.freeze({ minTeeth: 12, maxTeeth: 150, maxStages: 2 });

/**
 * Split n into exactly `count` factors in [lo, hi], minimising their sum.
 * Factors are returned in descending order, or null if impossible.
 * @param {number} n
 * @param {number} count
 * @param {number} lo
 * @param {number} hi
 * @param {number} [minFactor] internal: factors must be >= this (avoids permutations)
 * @returns {number[] | null}
 */
export function factorInto(n, count, lo, hi, minFactor = lo) {
  if (count === 1) return n >= minFactor && n <= hi ? [n] : null;
  /** @type {number[] | null} */
  let best = null;
  let bestSum = Infinity;
  const limit = Math.min(hi, Math.floor(Math.pow(n, 1 / count) + 1e-9));
  // Search downward: factors closest to the balanced root give the smallest sums.
  for (let f = limit; f >= minFactor; f--) {
    if (n % f !== 0) continue;
    const rest = factorInto(n / f, count - 1, lo, hi, f);
    if (!rest) continue;
    const sum = f + rest.reduce((a, b) => a + b, 0);
    if (sum < bestSum) {
      bestSum = sum;
      best = [...rest, f];
    }
    if (count === 2) break; // the first hit from the root down is optimal for pairs
  }
  return best ? best.sort((a, b) => b - a) : null;
}

/**
 * Validate solver options and fill defaults.
 * @param {SolveOptions} opts
 */
export function normaliseOptions(opts = {}) {
  const minTeeth = opts.minTeeth ?? DEFAULT_LIMITS.minTeeth;
  const maxTeeth = opts.maxTeeth ?? DEFAULT_LIMITS.maxTeeth;
  const maxStages = opts.maxStages ?? DEFAULT_LIMITS.maxStages;
  const maxResults = opts.maxResults ?? 12;
  const maxCycle = opts.maxCycle ?? Infinity;
  if (!(maxCycle >= 1)) throw new RangeError('The cycle limit must be at least 1 crank turn.');
  if (!Number.isInteger(minTeeth) || minTeeth < 6) throw new RangeError('Minimum teeth must be a whole number of at least 6.');
  if (!Number.isInteger(maxTeeth) || maxTeeth > 400) throw new RangeError('Maximum teeth must be a whole number up to 400.');
  if (maxTeeth < minTeeth) throw new RangeError('Maximum teeth must be at least the minimum.');
  if (!Number.isInteger(maxStages) || maxStages < 1 || maxStages > 3) throw new RangeError('Stages must be 1, 2 or 3.');
  return { minTeeth, maxTeeth, maxStages, maxResults, maxCycle };
}

/**
 * Build a train from p/q with exactly `stages` stages, or null.
 * @param {number} p
 * @param {number} q
 * @param {number} stages
 * @param {number} lo
 * @param {number} hi
 * @param {number} maxMultipliers
 * @returns {{ drivers: number[], driven: number[], m: number } | null}
 */
function realise(p, q, stages, lo, hi, maxMultipliers) {
  const cap = Math.pow(hi, stages);
  const floor = Math.pow(lo, stages);
  const mMin = Math.max(1, Math.ceil(floor / Math.min(p, q)));
  const mMax = Math.floor(cap / Math.max(p, q));
  /** @type {{ drivers: number[], driven: number[], m: number } | null} */
  let best = null;
  let bestSum = Infinity;
  let tried = 0;
  for (let m = mMin; m <= mMax && tried < maxMultipliers; m++, tried++) {
    const drivers = factorInto(m * p, stages, lo, hi);
    if (!drivers) continue;
    const driven = factorInto(m * q, stages, lo, hi);
    if (!driven) continue;
    const sum = drivers.reduce((a, b) => a + b, 0) + driven.reduce((a, b) => a + b, 0);
    if (sum < bestSum) {
      bestSum = sum;
      best = { drivers, driven, m };
    }
    // Larger multipliers only add teeth once a solution exists; a few more tries are enough.
    if (best && m > best.m * 2 + 4) break;
  }
  return best;
}

/**
 * Pair drivers with driven gears. Largest with largest keeps stage ratios similar,
 * so no single pair is extreme (closer to how real trains are designed). The product is unchanged.
 * @param {number[]} drivers descending
 * @param {number[]} driven descending
 * @returns {Stage[]}
 */
function pairStages(drivers, driven) {
  return drivers.map((a, i) => ({ driver: a, driven: driven[i] }));
}

/**
 * Keep only trains not dominated on (error, totalTeeth).
 * @param {Train[]} trains
 * @returns {Train[]}
 */
export function paretoFront(trains) {
  const sorted = [...trains].sort((a, b) => a.totalTeeth - b.totalTeeth || a.error - b.error);
  /** @type {Train[]} */
  const front = [];
  let bestError = Infinity;
  for (const t of sorted) {
    if (t.error < bestError - 1e-15) {
      front.push(t);
      bestError = t.error;
    }
  }
  return front;
}

/**
 * Find Pareto-optimal gear trains for target ratio R.
 * @param {number} R output turns per crank turn
 * @param {SolveOptions} [options]
 * @returns {{ trains: Train[], message: string | null }}
 */
export function solveTrains(R, options = {}) {
  if (!Number.isFinite(R) || R <= 0) throw new RangeError('The ratio must be a positive finite number.');
  const { minTeeth: lo, maxTeeth: hi, maxStages, maxResults, maxCycle } = normaliseOptions(options);

  /** @type {Map<string, Train>} */
  const found = new Map();
  for (let s = 1; s <= maxStages; s++) {
    const cap = Math.pow(hi, s);
    const maxMultipliers = s === 3 ? 400 : 4000;
    /** @type {Map<string, { p: number, q: number, fromConvergent: boolean }>} */
    const candidates = new Map();
    for (const a of bestApproximations(R, cap)) {
      candidates.set(`${a.p}/${a.q}`, { p: a.p, q: a.q, fromConvergent: a.kind === 'convergent' });
    }
    if (s <= 2) {
      // Exhaustive sweep: nearest numerator for every denominator.
      const qMax = Math.min(cap, Math.floor(cap / R), maxCycle);
      for (let q = 1; q <= qMax; q++) {
        const p0 = Math.round(R * q);
        if (p0 < 1 || p0 > cap) continue;
        const f = reduce(p0, q);
        const key = `${f.p}/${f.q}`;
        if (!candidates.has(key)) candidates.set(key, { ...f, fromConvergent: false });
      }
    }
    for (const c of candidates.values()) {
      if (c.q > maxCycle) continue;
      const built = realise(c.p, c.q, s, lo, hi, maxMultipliers);
      if (!built) continue;
      const stages = pairStages(built.drivers, built.driven);
      const ratio = c.p / c.q;
      const totalTeeth = stages.reduce((n, st) => n + st.driver + st.driven, 0);
      const train = {
        p: c.p,
        q: c.q,
        ratio,
        error: Math.abs(ratio - R),
        relativeError: Math.abs(ratio / R - 1),
        stages,
        totalTeeth,
        fromConvergent: c.fromConvergent,
      };
      const key = `${c.p}/${c.q}`;
      const prev = found.get(key);
      if (!prev || prev.totalTeeth > totalTeeth) found.set(key, train);
    }
  }

  const front = paretoFront([...found.values()]);
  // Keep the most accurate end of the front plus the simplest train.
  const trains = front.length > maxResults ? [front[0], ...front.slice(-(maxResults - 1))] : front;
  trains.sort((a, b) => a.error - b.error || a.totalTeeth - b.totalTeeth);
  const message = trains.length
    ? null
    : `No train fits ${lo}–${hi} teeth with ${maxStages} stage${maxStages > 1 ? 's' : ''}. Try more stages or a wider tooth range.`;
  return { trains, message };
}

/**
 * Exact ratio of an explicit train, in lowest terms.
 * @param {Stage[]} stages
 */
export function trainRatio(stages) {
  let p = 1;
  let q = 1;
  for (const s of stages) {
    const f = reduce(p * s.driver, q * s.driven);
    p = f.p;
    q = f.q;
  }
  return { p, q };
}
