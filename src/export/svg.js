// Laser-cut SVG export (millimetres). Red hairlines cut, blue lines engrave.
import { gearOutline, gearRadii, pathData } from '../geom/gear.js';
import { layoutTrain } from '../geom/train.js';

/**
 * @typedef {import('../math/solver.js').Stage} Stage
 * @typedef {{ id: string, kind: 'gear' | 'plate', x: number, y: number, w: number, h: number, teeth?: number, label: string }} Part
 * @typedef {{ moduleMm?: number, boreMm?: number, gapMm?: number, sheetWidthMm?: number }} ExportOptions
 */

const CUT = 'stroke="#ff0000" stroke-width="0.1" fill="none"';
const ENGRAVE = 'stroke="#0000ff" stroke-width="0.1" fill="none"';

/**
 * Lay out every part on a sheet with shelf packing. Parts never overlap.
 * @param {Stage[]} stages
 * @param {ExportOptions} [opts]
 */
export function exportLayout(stages, opts = {}) {
  const moduleMm = opts.moduleMm ?? 2;
  const boreMm = opts.boreMm ?? 4;
  const gap = opts.gapMm ?? 4;
  const sheetW = opts.sheetWidthMm ?? 600;
  if (!(moduleMm > 0) || !(boreMm > 0) || !(gap >= 0) || !(sheetW > 0)) {
    throw new RangeError('Export sizes must be positive.');
  }
  const layout = layoutTrain(stages, moduleMm);

  // Mounting plate: covers every shaft with margin for the largest gear on it.
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of layout.shafts) {
    minX = Math.min(minX, s.x); minY = Math.min(minY, s.y);
    maxX = Math.max(maxX, s.x); maxY = Math.max(maxY, s.y);
  }
  const margin = 12;
  const plate = { w: maxX - minX + 2 * margin, h: maxY - minY + 2 * margin, ox: margin - minX, oy: margin - minY };

  /** @type {Array<{ id: string, kind: 'gear' | 'plate', w: number, h: number, teeth?: number, label: string }>} */
  const items = [{ id: 'plate', kind: 'plate', w: plate.w, h: plate.h, label: 'Mounting plate' }];
  layout.gears.forEach((g, i) => {
    const d = 2 * gearRadii(g.teeth, moduleMm).outer;
    items.push({
      id: `gear-${i}`,
      kind: 'gear',
      w: d,
      h: d,
      teeth: g.teeth,
      label: `S${g.stage + 1} ${g.role === 'driver' ? 'driver' : 'driven'} ${g.teeth}T`,
    });
  });

  // Shelf packing: tallest first, fill rows left to right.
  const order = [...items].sort((a, b) => b.h - a.h);
  /** @type {Part[]} */
  const parts = [];
  let x = gap, y = gap, rowH = 0, width = 0;
  for (const it of order) {
    if (x + it.w + gap > sheetW && x > gap) {
      y += rowH + gap;
      x = gap;
      rowH = 0;
    }
    parts.push({ ...it, x, y });
    x += it.w + gap;
    rowH = Math.max(rowH, it.h);
    width = Math.max(width, x);
  }
  const height = y + rowH + gap;
  return { parts, layout, plate, width, height, moduleMm, boreMm };
}

/**
 * Build the SVG document string.
 * @param {Stage[]} stages
 * @param {ExportOptions & { title?: string }} [opts]
 */
export function exportSvg(stages, opts = {}) {
  const { parts, layout, plate, width, height, moduleMm, boreMm } = exportLayout(stages, opts);
  const f = (/** @type {number} */ v) => Number(v.toFixed(3));
  /** @type {string[]} */
  const body = [];
  for (const part of parts) {
    if (part.kind === 'plate') {
      body.push(`<g id="plate"><rect x="${f(part.x)}" y="${f(part.y)}" width="${f(part.w)}" height="${f(part.h)}" rx="4" ${CUT}/>`);
      layout.shafts.forEach((s, i) => {
        const cx = part.x + plate.ox + s.x;
        const cy = part.y + plate.oy + s.y;
        body.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(boreMm / 2)}" ${CUT}/>`);
        body.push(`<text x="${f(cx + boreMm)}" y="${f(cy - boreMm)}" font-size="3" font-family="monospace" ${ENGRAVE}>${i === 0 ? 'CRANK' : `SHAFT ${i}`}</text>`);
      });
      body.push('</g>');
    } else if (part.teeth) {
      const cx = part.x + part.w / 2;
      const cy = part.y + part.h / 2;
      const pts = gearOutline(part.teeth, moduleMm, { samples: 6 });
      body.push(`<g id="${part.id}"><path d="${pathData(pts, cx, cy)}" ${CUT}/>`);
      body.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(boreMm / 2)}" ${CUT}/>`);
      body.push(`<text x="${f(cx)}" y="${f(cy + boreMm + 3)}" font-size="2.5" text-anchor="middle" font-family="monospace" ${ENGRAVE}>${part.label}</text></g>`);
    }
  }
  const title = (opts.title ?? 'Gearwork train').replace(/[<>&"]/g, '');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${f(width)}mm" height="${f(height)}mm" viewBox="0 0 ${f(width)} ${f(height)}">`,
    `<title>${title} (module ${moduleMm} mm, bore ${boreMm} mm). Red = cut, blue = engrave.</title>`,
    ...body,
    '</svg>',
  ].join('\n');
}
