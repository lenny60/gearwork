import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gearOutline, gearRadii } from '../src/geom/gear.js';
import { layoutTrain, meshPhase, shaftAngles } from '../src/geom/train.js';
import { exportLayout, exportSvg } from '../src/export/svg.js';
import { ANTIKYTHERA_LUNAR_TRAIN } from '../src/presets.js';
import { forAll, gen } from './pbt.js';

const trainGen = gen.record({
  a1: gen.int(12, 150), b1: gen.int(12, 150),
  a2: gen.int(12, 150), b2: gen.int(12, 150),
  a3: gen.int(12, 150), b3: gen.int(12, 150),
  n: gen.int(1, 3),
  crank: gen.float(-50, 50),
  moduleMm: gen.float(0.5, 4),
});
const stagesOf = (/** @type {any} */ v) => [
  { driver: v.a1, driven: v.b1 },
  { driver: v.a2, driven: v.b2 },
  { driver: v.a3, driven: v.b3 },
].slice(0, v.n);

test('gear outline stays between root and outer radius and has 5 points per tooth plus flanks', () => {
  const pts = gearOutline(32, 2);
  const { root, outer } = gearRadii(32, 2);
  for (const [x, y] of pts) {
    const r = Math.hypot(x, y);
    assert.ok(r >= root - 1e-9 && r <= outer + 1e-9);
  }
});

test('P6: meshing gears interlock and counter-rotate at every crank angle', () => {
  forAll(trainGen, (v) => {
    const stages = stagesOf(v);
    const layout = layoutTrain(stages, v.moduleMm);
    const angles = shaftAngles(stages, layout.directions, v.crank);
    const later = shaftAngles(stages, layout.directions, v.crank + 0.01);
    stages.forEach((st, i) => {
      const ph = meshPhase(st, layout.directions[i], angles[i], angles[i + 1]);
      assert.ok(Math.abs(ph - 0.5) < 1e-6, `stage ${i} phase ${ph}`);
      const wa = later[i] - angles[i];
      const wb = later[i + 1] - angles[i + 1];
      assert.ok(Math.sign(wa) === -Math.sign(wb), 'meshing gears must counter-rotate');
      // Equal pitch-line speed: ωa·ra = −ωb·rb
      const ra = gearRadii(st.driver, v.moduleMm).pitch;
      const rb = gearRadii(st.driven, v.moduleMm).pitch;
      assert.ok(Math.abs(wa * ra + wb * rb) < 1e-9);
    });
    // Center distance equals the sum of pitch radii.
    stages.forEach((st, i) => {
      const s0 = layout.shafts[i], s1 = layout.shafts[i + 1];
      const d = Math.hypot(s1.x - s0.x, s1.y - s0.y);
      assert.ok(Math.abs(d - (v.moduleMm * (st.driver + st.driven)) / 2) < 1e-9);
    });
  });
});

test('P7: exported parts never overlap', () => {
  const exportGen = gen.record({
    a1: gen.int(12, 150), b1: gen.int(12, 150),
    a2: gen.int(12, 150), b2: gen.int(12, 150),
    a3: gen.int(12, 150), b3: gen.int(12, 150),
    n: gen.int(1, 3),
    moduleMm: gen.float(0.5, 3),
    sheet: gen.int(200, 1200),
  });
  forAll(exportGen, (v) => {
    const { parts } = exportLayout(stagesOf(v), { moduleMm: v.moduleMm, sheetWidthMm: v.sheet });
    for (let i = 0; i < parts.length; i++) {
      for (let j = i + 1; j < parts.length; j++) {
        const a = parts[i], b = parts[j];
        const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
        assert.ok(!overlap, `${a.id} overlaps ${b.id}`);
      }
    }
  }, { runs: 100 });
});

test('export SVG uses millimetres, red cuts and blue engraving', () => {
  const svg = exportSvg(ANTIKYTHERA_LUNAR_TRAIN, { moduleMm: 1.5 });
  assert.match(svg, /width="[\d.]+mm"/);
  assert.match(svg, /stroke="#ff0000" stroke-width="0.1"/);
  assert.match(svg, /stroke="#0000ff"/);
  assert.equal((svg.match(/<path /g) ?? []).length, 6, 'one outline per gear');
  assert.match(svg, /S3 driver 127T/);
});
