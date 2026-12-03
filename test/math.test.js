import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestApproximations, continuedFraction, convergents, gcd, reduce } from '../src/math/contfrac.js';
import { solveTrains, trainRatio, factorInto, paretoFront } from '../src/math/solver.js';
import { accumulatedErrorDays, driftReport } from '../src/math/drift.js';
import { ANTIKYTHERA_LUNAR_TRAIN, PRESETS, YEAR } from '../src/presets.js';
import { forAll, gen } from './pbt.js';

const ratioOf = (/** @type {string} */ id) => {
  const p = PRESETS.find((x) => x.id === id);
  if (!p) throw new Error(id);
  return p.crankDays / p.targetDays;
};
const has = (/** @type {{p:number,q:number}[]} */ list, /** @type {number} */ p, /** @type {number} */ q) => list.some((f) => f.p === p && f.q === q);

// ---------- Known historical results (steering/math-reference.md) ----------

test('synodic month: continued fraction and Metonic 235/19', () => {
  const R = ratioOf('moon');
  assert.deepEqual(continuedFraction(R).slice(0, 7), [12, 2, 1, 2, 1, 1, 17]);
  const c = convergents(continuedFraction(R));
  assert.ok(has(c, 235, 19));
  assert.ok(has(c, 4131, 334));
  const d = driftReport(R, 235 / 19);
  assert.ok(Math.abs(d.yearsPerDayOfError - 218.9) < 0.1, `got ${d.yearsPerDayOfError}`);
});

test('sidereal month: convergents 147/11 then 254/19', () => {
  const R = ratioOf('sidereal');
  assert.deepEqual(continuedFraction(R).slice(0, 7), [13, 2, 1, 2, 1, 1, 13]);
  const c = convergents(continuedFraction(R)).slice(0, 7);
  assert.deepEqual(c.map((f) => `${f.p}/${f.q}`), ['13/1', '27/2', '40/3', '107/8', '147/11', '254/19', '3449/258']);
});

test('Antikythera lunar train is exactly 254/19', () => {
  assert.deepEqual(trainRatio(ANTIKYTHERA_LUNAR_TRAIN), { p: 254, q: 19 });
});

test('Venus 5/8 is a convergent; Mars 133/284 is a mediant, not a best approximation', () => {
  assert.ok(has(convergents(continuedFraction(ratioOf('venus'))), 5, 8));
  const R = ratioOf('mars');
  const c = convergents(continuedFraction(R));
  assert.ok(has(c, 37, 79) && has(c, 96, 205));
  // 133/284 = (37 + 96) / (79 + 205). With the modern period, 96/205 is closer.
  assert.ok(Math.abs(96 / 205 - R) < Math.abs(133 / 284 - R));
  assert.ok(!has(bestApproximations(R, 1000), 133, 284));
});

test('Antikythera mode: limited to a 19-year cycle, the solver rediscovers 254/19', () => {
  const { trains } = solveTrains(ratioOf('sidereal'), { maxStages: 2, maxCycle: 19 });
  assert.equal(`${trains[0].p}/${trains[0].q}`, '254/19');
});

test('without the 19-year limit, the solver beats the ancient train with fewer teeth', () => {
  const R = ratioOf('sidereal');
  const ancientTeeth = ANTIKYTHERA_LUNAR_TRAIN.reduce((n, s) => n + s.driver + s.driven, 0);
  const ancientError = Math.abs(254 / 19 - R);
  const { trains } = solveTrains(R, { maxStages: 2 });
  assert.ok(trains.some((t) => t.error < ancientError && t.totalTeeth < ancientTeeth));
});

test('solver finds 235/19 for the synodic month', () => {
  const { trains } = solveTrains(ratioOf('moon'), { maxStages: 2 });
  assert.ok(trains.some((t) => t.p === 235 && t.q === 19));
});

test('solver reports when nothing fits', () => {
  const r = solveTrains(1000, { minTeeth: 12, maxTeeth: 20, maxStages: 1 });
  assert.equal(r.trains.length, 0);
  assert.match(r.message ?? '', /No train fits/);
});

test('invalid inputs throw readable RangeErrors', () => {
  assert.throws(() => continuedFraction(-1), RangeError);
  assert.throws(() => solveTrains(Number.NaN), RangeError);
  assert.throws(() => solveTrains(2, { minTeeth: 50, maxTeeth: 20 }), /at least the minimum/);
  assert.throws(() => reduce(1, 0), RangeError);
});

test('exact train reports no drift', () => {
  assert.equal(driftReport(2, 2).exact, true);
});

test('solver meets the 500 ms budget with default limits', () => {
  for (const p of PRESETS) {
    const t0 = performance.now();
    solveTrains(p.crankDays / p.targetDays);
    const ms = performance.now() - t0;
    assert.ok(ms < 500, `${p.id} took ${ms.toFixed(0)} ms`);
  }
});

// ---------- Property-based tests (design.md correctness properties) ----------

test('P1: every convergent after the first beats all fractions with a smaller or equal denominator', () => {
  // PBT caught a wrong property here: the 0th convergent floor(x) is NOT a best
  // approximation (x = 17.96: 18/1 beats 17/1). The theorem holds from n >= 1.
  forAll(gen.record({ x: gen.float(0.05, 40) }), ({ x }) => {
    for (const c of convergents(continuedFraction(x)).slice(1).filter((f) => f.q <= 300)) {
      const errC = Math.abs(c.p / c.q - x);
      for (let q = 1; q <= c.q; q++) {
        const p = Math.round(x * q);
        assert.ok(errC <= Math.abs(p / q - x) + 1e-12, `x=${x}: ${p}/${q} beats convergent ${c.p}/${c.q}`);
      }
    }
  }, { runs: 150 });
});

const solverInput = gen.record({
  R: gen.float(0.02, 60),
  lo: gen.int(8, 20),
  span: gen.int(10, 120),
  stages: gen.int(1, 3),
});

test('P2 + P3: trains are exact, within limits, and use the stated stage counts', () => {
  forAll(solverInput, ({ R, lo, span, stages }) => {
    const hi = lo + span;
    const { trains } = solveTrains(R, { minTeeth: lo, maxTeeth: hi, maxStages: stages });
    for (const t of trains) {
      assert.deepEqual(trainRatio(t.stages), { p: t.p, q: t.q }, 'stated fraction must equal tooth product');
      assert.equal(gcd(t.p, t.q), 1, 'fraction must be in lowest terms');
      assert.ok(t.stages.length >= 1 && t.stages.length <= stages);
      for (const s of t.stages) {
        assert.ok(s.driver >= lo && s.driver <= hi && s.driven >= lo && s.driven <= hi, `tooth count out of [${lo}, ${hi}]`);
      }
      assert.equal(t.totalTeeth, t.stages.reduce((n, s) => n + s.driver + s.driven, 0));
    }
  }, { runs: 60 });
});

test('P4: no returned train is dominated by another', () => {
  forAll(solverInput, ({ R, lo, span, stages }) => {
    const { trains } = solveTrains(R, { minTeeth: lo, maxTeeth: lo + span, maxStages: stages });
    for (const a of trains) {
      for (const b of trains) {
        if (a === b) continue;
        const dominated = b.error <= a.error && b.totalTeeth <= a.totalTeeth && (b.error < a.error || b.totalTeeth < a.totalTeeth);
        assert.ok(!dominated, `${a.p}/${a.q} dominated by ${b.p}/${b.q}`);
      }
    }
  }, { runs: 60 });
  // And paretoFront itself on random synthetic points.
  forAll(gen.record({ n: gen.int(1, 40), s: gen.int(1, 1e6) }), ({ n, s }) => {
    let x = s;
    const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
    const pts = Array.from({ length: n }, () => ({ error: rnd(), totalTeeth: Math.floor(rnd() * 100) }));
    const front = paretoFront(/** @type {any} */ (pts));
    for (const a of front) for (const b of pts) {
      assert.ok(!(b.error < a.error && b.totalTeeth < a.totalTeeth));
    }
  });
});

test('P5: drift round-trip — after the reported time the error is exactly one day', () => {
  forAll(gen.record({ R: gen.float(0.01, 100), rel: gen.float(1e-9, 0.2), sign: gen.int(0, 1) }), ({ R, rel, sign }) => {
    const r = R * (1 + (sign ? rel : -rel));
    const d = driftReport(R, r);
    const err = Math.abs(accumulatedErrorDays(d.daysPerDayOfError, R, r));
    assert.ok(Math.abs(err - 1) < 1e-6, `error ${err}`);
    assert.equal(d.direction, sign ? 'fast' : 'slow');
  });
});

test('factorInto returns factors in range whose product is n', () => {
  forAll(gen.record({ n: gen.int(1, 40000), k: gen.int(1, 3) }), ({ n, k }) => {
    const f = factorInto(n, k, 10, 150);
    if (f) {
      assert.equal(f.length, k);
      assert.equal(f.reduce((a, b) => a * b, 1), n);
      for (const x of f) assert.ok(x >= 10 && x <= 150);
    }
  });
});

test('YEAR constant matches steering reference', () => {
  assert.equal(YEAR, 365.24219);
});
