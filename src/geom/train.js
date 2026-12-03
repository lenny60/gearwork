// Train layout and meshing rotation.
import { gearRadii } from './gear.js';

/**
 * @typedef {import('../math/solver.js').Stage} Stage
 * @typedef {{ x: number, y: number }} Shaft
 * @typedef {{ teeth: number, shaft: number, role: 'driver' | 'driven', stage: number, layer: number }} PlacedGear
 * @typedef {{ shafts: Shaft[], gears: PlacedGear[], directions: number[], moduleMm: number }} Layout
 */

/**
 * Place shafts so each stage's gears mesh at the correct center distance.
 * Stage i: driver on shaft i meshes with driven on shaft i+1.
 * @param {Stage[]} stages
 * @param {number} moduleMm
 * @returns {Layout}
 */
export function layoutTrain(stages, moduleMm) {
  if (!stages.length) throw new RangeError('A train needs at least one stage.');
  /** @type {Shaft[]} */
  const shafts = [{ x: 0, y: 0 }];
  /** @type {number[]} */
  const directions = [];
  /** @type {PlacedGear[]} */
  const gears = [];
  stages.forEach((st, i) => {
    const phi = i % 2 === 0 ? -0.45 : 0.45; // zig-zag keeps neighbouring stages apart
    const d = (moduleMm * (st.driver + st.driven)) / 2;
    const from = shafts[i];
    shafts.push({ x: from.x + d * Math.cos(phi), y: from.y + d * Math.sin(phi) });
    directions.push(phi);
    gears.push({ teeth: st.driver, shaft: i, role: 'driver', stage: i, layer: 2 * i + 1 });
    gears.push({ teeth: st.driven, shaft: i + 1, role: 'driven', stage: i, layer: 2 * i });
  });
  return { shafts, gears, directions, moduleMm };
}

/**
 * Absolute rotation (radians) of every shaft for a crank angle.
 * Driven angle: θb = −(a/b)(θa − φ) + φ + π + π/b, so teeth interlock at every angle.
 * @param {Stage[]} stages
 * @param {number[]} directions
 * @param {number} crankRad
 * @returns {number[]}
 */
export function shaftAngles(stages, directions, crankRad) {
  const angles = [crankRad];
  stages.forEach((st, i) => {
    const phi = directions[i];
    const a = angles[i];
    angles.push((-(st.driver / st.driven) * (a - phi)) + phi + Math.PI + Math.PI / st.driven);
  });
  return angles;
}

/**
 * Mesh phase check used by tests: for every stage this value must be 1/2 (mod 1).
 * It is the driver's tooth phase toward the contact line plus the driven gear's phase.
 * @param {Stage} st
 * @param {number} phi
 * @param {number} thetaA
 * @param {number} thetaB
 */
export function meshPhase(st, phi, thetaA, thetaB) {
  const v = ((thetaA - phi) * st.driver) / (2 * Math.PI) + ((thetaB - phi - Math.PI) * st.driven) / (2 * Math.PI);
  return ((v % 1) + 1) % 1;
}

/**
 * Bounding box of a laid-out train including outer radii.
 * @param {Layout} layout
 */
export function layoutBounds(layout) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const g of layout.gears) {
    const { outer } = gearRadii(g.teeth, layout.moduleMm);
    const s = layout.shafts[g.shaft];
    minX = Math.min(minX, s.x - outer);
    minY = Math.min(minY, s.y - outer);
    maxX = Math.max(maxX, s.x + outer);
    maxY = Math.max(maxY, s.y + outer);
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}
