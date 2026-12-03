// Continued fractions and best rational approximations.
// Pure functions only (see .kiro/steering/tech.md).

/** @typedef {{ p: number, q: number }} Fraction */

/**
 * Greatest common divisor of two non-negative integers.
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * Reduce a fraction to lowest terms with a positive denominator.
 * @param {number} p
 * @param {number} q
 * @returns {Fraction}
 */
export function reduce(p, q) {
  if (!Number.isInteger(p) || !Number.isInteger(q) || q === 0) {
    throw new RangeError(`Not a valid fraction: ${p}/${q}`);
  }
  const g = gcd(p, q) || 1;
  const s = q < 0 ? -1 : 1;
  return { p: (s * p) / g, q: (s * q) / g };
}

/**
 * Continued-fraction terms [a0; a1, a2, ...] of a positive real number.
 * @param {number} x
 * @param {number} [maxTerms]
 * @returns {number[]}
 */
export function continuedFraction(x, maxTerms = 24) {
  if (!Number.isFinite(x) || x <= 0) {
    throw new RangeError('The ratio must be a positive finite number.');
  }
  const terms = [];
  let v = x;
  for (let i = 0; i < maxTerms; i++) {
    const a = Math.floor(v);
    terms.push(a);
    const frac = v - a;
    if (frac < 1e-12) break;
    v = 1 / frac;
    if (!Number.isFinite(v) || v > 1e12) break;
  }
  return terms;
}

/**
 * Convergents h_n / k_n of a continued fraction.
 * @param {number[]} terms
 * @returns {Fraction[]}
 */
export function convergents(terms) {
  /** @type {Fraction[]} */
  const out = [];
  let [h2, h1] = [0, 1];
  let [k2, k1] = [1, 0];
  for (const a of terms) {
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (!Number.isSafeInteger(h) || !Number.isSafeInteger(k)) break;
    out.push({ p: h, q: k });
    [h2, h1] = [h1, h];
    [k2, k1] = [k1, k];
  }
  return out;
}

/**
 * @typedef {{ p: number, q: number, kind: 'convergent' | 'semiconvergent', index: number }} Approximation
 */

/**
 * Best rational approximations of x: all convergents plus the semiconvergents
 * between them, with denominator and numerator bounded by `maxValue`.
 * Sorted by denominator.
 * @param {number} x
 * @param {number} maxValue
 * @returns {Approximation[]}
 */
export function bestApproximations(x, maxValue) {
  const terms = continuedFraction(x);
  /** @type {Approximation[]} */
  const out = [];
  let [h2, h1] = [0, 1];
  let [k2, k1] = [1, 0];
  for (let n = 0; n < terms.length; n++) {
    const a = terms[n];
    // Semiconvergents (h2 + j*h1) / (k2 + j*k1) for j in [ceil(a/2), a-1].
    // When a is even, j = a/2 is only sometimes a best approximation; we include it,
    // because the solver ranks by actual error anyway.
    if (n > 0) {
      for (let j = Math.max(1, Math.ceil(a / 2)); j < a; j++) {
        const p = h2 + j * h1;
        const q = k2 + j * k1;
        if (p > maxValue || q > maxValue) break;
        out.push({ p, q, kind: 'semiconvergent', index: n });
      }
    }
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (h > maxValue || k > maxValue || !Number.isSafeInteger(h)) break;
    out.push({ p: h, q: k, kind: 'convergent', index: n });
    [h2, h1] = [h1, h];
    [k2, k1] = [k1, k];
  }
  return out.filter((f) => f.p > 0).sort((a, b) => a.q - b.q);
}
