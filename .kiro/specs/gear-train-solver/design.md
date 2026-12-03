# Design: Gearwork

## Architecture
Static site, plain ES modules, no dependencies. Pure logic is separated from the DOM so that it can be tested in Node.

```
index.html
src/
  math/contfrac.js   continued fractions, convergents, best approximations
  math/solver.js     factor fractions into tooth counts, Pareto filter
  math/drift.js      drift in plain words
  geom/gear.js       involute gear outline (SVG path, any units)
  geom/train.js      shaft layout, center distances, rotation of every gear
  export/svg.js      laser-cut SVG string
  presets.js         reference periods (from steering/math-reference.md)
  ui/app.js          state, rendering, crank, simulation loop, URL hash
  ui/lesson.js       guided five-step lesson
test/                node:test unit tests + property tests (test/pbt.js harness)
```

## Data flow
inputs (periods, units, stage count, tooth limits) → `R` → `bestApproximations(R)` → `solveTrains()` → Pareto list → selected train → `layoutTrain()` → render + `driftReport()` → optional `exportSvg()`.

## Algorithms

### Best rational approximations (`contfrac.js`)
Expand R into continued-fraction terms a0, a1, … (stop when the remainder is below 1e-12 or 24 terms). Convergents use the standard recurrence h_n = a_n h_{n-1} + h_{n-2}. Semiconvergents (h_{n-2} + k·h_{n-1}) / (…) for k = ceil(a_n/2) … a_n − 1 are included, because historical ratios such as Mars 133/284 are semiconvergents.

### Train search (`solver.js`)
For s stages and limits [lo, hi], numerator and denominator must each factor into s integers in [lo, hi].
1. Candidates: all best approximations p/q with q ≤ hi^s and p ≤ hi^s, plus, for s ≤ 2, the nearest p for every q ≤ hi^s (an exhaustive sweep, which catches near-best fractions that factor well).
2. For each candidate and each multiplier m (m·p, m·q ≤ hi^s), find a factorisation of m·p and m·q into s factors in range that minimises total teeth.
3. Keep Pareto-optimal trains on (absolute error, total teeth). Sort by error.

### Gear outline (`gear.js`)
Standard involute spur gear: module m, pressure angle 20°, addendum m, dedendum 1.25 m. Base radius r_b = r cos 20°. Each flank samples the involute (r_b(cos t + t sin t), r_b(sin t − t cos t)). Below the base circle the flank is radial. Tooth 0 is centred on local angle 0.

### Meshing (`train.js`)
Stage i: driver a_i on shaft i meshes with driven b_i on shaft i+1. Center distance = m(a_i + b_i)/2. Driven angle θ_b = −(a/b)(θ_a − φ) + φ + π + π/b, where φ is the direction from driver to driven. The π/b term puts a gap opposite a tooth, so the teeth interlock for every crank angle (the relation is linear).

## Correctness properties (property-based tests)
- **P1 Convergent quality** (Req 2.2): every convergent p/q **after the first** is at least as close to R as every fraction with denominator ≤ q. Checked against brute force for random R. (The first version of this property included floor(R); the property test found x = 17.96, where 18/1 beats 17/1, and the property was corrected.)
- **P2 Exact ratio** (Req 3.3): for every returned train, the product of driver teeth ÷ product of driven teeth equals the stated fraction exactly, in lowest terms.
- **P3 Limits** (Req 3.1): every tooth count lies in [lo, hi] and the stage count equals s.
- **P4 Pareto** (Req 3.2): no returned train is dominated by another returned train.
- **P5 Drift round-trip** (Req 4.1): elapsed days × |r/R − 1| at the reported drift time equals 1 day (within 1e-9 relative).
- **P6 Mesh** (Req 5.1, 5.2): for any crank angle, the pitch-circle surface speeds of meshing gears are equal and directions are opposite.
- **P7 Export layout** (Req 7.3): no two exported part bounding boxes overlap.

## Error handling
Module boundaries throw `RangeError` with a readable message. The UI catches it, shows it next to the input, and keeps the last valid train.

## Testing strategy
Unit tests pin the known historical results from `steering/math-reference.md`. Property tests use a seeded generator (`test/pbt.js`) so failures are reproducible from the printed seed, and they shrink numeric inputs by halving toward simpler values.
