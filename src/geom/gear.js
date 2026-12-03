// Involute spur gear outlines.

/** @typedef {[number, number]} Point */

const inv = (/** @type {number} */ a) => Math.tan(a) - a;

/**
 * Key radii of a standard spur gear.
 * @param {number} teeth
 * @param {number} moduleMm
 */
export function gearRadii(teeth, moduleMm) {
  if (!Number.isInteger(teeth) || teeth < 6) throw new RangeError('A gear needs a whole number of at least 6 teeth.');
  if (!(moduleMm > 0)) throw new RangeError('Module must be positive.');
  const pitch = (moduleMm * teeth) / 2;
  return {
    pitch,
    outer: pitch + moduleMm,
    root: pitch - 1.25 * moduleMm,
    base: pitch * Math.cos((20 * Math.PI) / 180),
  };
}

/**
 * Outline points of an involute gear centred on (0, 0), tooth 0 centred on angle 0.
 * @param {number} teeth
 * @param {number} moduleMm
 * @param {{ samples?: number }} [opts]
 * @returns {Point[]}
 */
export function gearOutline(teeth, moduleMm, opts = {}) {
  const samples = opts.samples ?? 5;
  const alpha = (20 * Math.PI) / 180;
  const { outer, root, base } = gearRadii(teeth, moduleMm);
  const halfPitchThick = Math.PI / (2 * teeth) + inv(alpha);
  /** half angular thickness of the tooth at radius r */
  const psi = (/** @type {number} */ r) => {
    const rr = Math.max(r, base);
    return halfPitchThick - inv(Math.acos(base / rr));
  };
  const start = Math.max(root, base);
  /** @type {number[]} */
  const radii = [];
  for (let i = 0; i <= samples; i++) radii.push(start + ((outer - start) * i) / samples);

  /** @type {Point[]} */
  const pts = [];
  const polar = (/** @type {number} */ r, /** @type {number} */ a) => /** @type {Point} */ ([r * Math.cos(a), r * Math.sin(a)]);
  for (let k = 0; k < teeth; k++) {
    const c = (2 * Math.PI * k) / teeth;
    const psiStart = psi(start);
    pts.push(polar(root, c - psiStart));
    for (const r of radii) pts.push(polar(r, c - Math.max(psi(r), 0)));
    for (let i = radii.length - 1; i >= 0; i--) pts.push(polar(radii[i], c + Math.max(psi(radii[i]), 0)));
    pts.push(polar(root, c + psiStart));
    pts.push(polar(root, c + Math.PI / teeth)); // middle of the root gap
  }
  return pts;
}

/**
 * SVG path data for a closed polygon.
 * @param {Point[]} pts
 * @param {number} [dx]
 * @param {number} [dy]
 * @param {number} [digits]
 */
export function pathData(pts, dx = 0, dy = 0, digits = 3) {
  const f = (/** @type {number} */ v) => Number(v.toFixed(digits));
  return `M${pts.map(([x, y]) => `${f(x + dx)} ${f(y + dy)}`).join('L')}Z`;
}
