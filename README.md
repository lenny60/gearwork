# Gearwork

**Raise a 2,000-year-old computer from the wreck.** Type any cycle and Gearwork finds a gear train that keeps it, the way the builders of the Antikythera mechanism did. Turn the crank, watch the gears mesh, see how far your mechanism drifts from the real sky, and export a laser-cut SVG.

Built for **Kiroween 2026** (Resurrection category) with Kiro.

- **Live app:** https://lenny60.github.io/gearwork/
- **Offline single-file copy:** https://lenny60.github.io/gearwork/gearwork-offline.html (save it and open from disk)
- **Demo video:** _add YouTube link_

## The dead tech

The Antikythera mechanism (made around the 2nd century BC, found in a Roman-era shipwreck in 1901) was a hand-cranked bronze computer. One turn of its crank was one year, and its dials showed the Moon, the Sun, eclipses and the calendar. Its builders had to turn awkward astronomical ratios into whole numbers of gear teeth. For the Moon's motion against the stars they used 64/38 × 48/24 × 127/32 = 254/19: 254 lunar laps in 19 years.

That craft, choosing tooth counts that approximate a real cycle, died with mechanical calendars and orreries. Gearwork brings it back with today's tools: continued fractions, an exhaustive search, live animation and laser cutters.

## Who it is for

- **STEM teachers and students:** ratios, continued fractions and the history of computing, with a five-step guided lesson.
- **Makers with a laser cutter:** a ready-to-cut file with gears, shaft holes and a mounting plate.
- **Clock and orrery hobbyists:** a quick ratio search with a visual drift check.

## Features

- **Any cycle:** presets for Moon phases, Moon vs stars, Venus and Mars, or type your own periods (hours, days, years, or fractions like `1/24`).
- **Continued-fraction panel:** the expansion of your ratio and its convergents, with the chosen one highlighted.
- **Pareto solver:** 1–3 stage trains within your tooth limits. Every option shown is Pareto-optimal: none is both less accurate and bigger than another.
- **Animated mechanism:** real involute gear teeth that mesh at every angle. Drag the crank or use the arrow keys.
- **Ghost pointer:** a translucent pointer shows where a perfect mechanism would point, so you can watch drift happen.
- **Drift meter:** "off by 1 day every 189.5 years", plus the error at the current simulated time. It glows red once the error passes a day.
- **Antikythera mode:** limited to a 19-year cycle, the solver rediscovers 254/19 on its own. Load the original three-stage train, then remove the limit and see a modern train that is more accurate with 114 teeth instead of 333.
- **Laser-cut export:** an SVG in millimetres. Red 0.1 mm lines cut, blue lines engrave. It includes every gear, the shaft holes, and a mounting plate with holes at the exact center distances.
- **Share links:** the URL holds the whole mechanism.
- **Offline and private:** no backend, no account, no tracking, no network requests, zero dependencies.

## Run it

```bash
git clone https://github.com/lenny60/gearwork.git
cd gearwork
python3 -m http.server 8080   # or any static file server
# open http://localhost:8080
```

To build a single file that runs straight from disk, run `node scripts/bundle.mjs` and open `dist/gearwork.html`.

**Tests:** `npm test` (Node 20+, nothing to install). **Type check:** `npm run typecheck` (needs `tsc`).

## How it works

| Module | Job |
|---|---|
| `src/math/contfrac.js` | Continued fractions, convergents, semiconvergents |
| `src/math/solver.js` | Splits candidate fractions into tooth counts and keeps the Pareto front |
| `src/math/drift.js` | Drift in plain words: one day of error every `1 / |r/R − 1|` days |
| `src/geom/gear.js` | Involute gear outlines (20° pressure angle) |
| `src/geom/train.js` | Shaft layout and meshing rotation |
| `src/export/svg.js` | Laser-cut sheet layout |
| `src/ui/` | The only code that touches the DOM |

The search works like this. For each stage count s, the candidates are every best rational approximation, plus the nearest fraction for every denominator up to maxTeeth^s. Each candidate p/q is scaled by m until both m·p and m·q split into s tooth counts within the limits, using the smallest total number of teeth. The results are then filtered to the Pareto front on (error, total teeth).

## How Kiro was used

The whole project was built in **Kiro Web** in one session, using spec-driven development. Everything Kiro used is committed in [`.kiro/`](.kiro).

**Spec** ([`.kiro/specs/gear-train-solver/`](.kiro/specs/gear-train-solver))
- `requirements.md` has 8 requirements in EARS form ("WHEN … THE SYSTEM SHALL …").
- `design.md` defines the module layout, the algorithms, and 7 numbered correctness properties (P1–P7), each linked to a requirement.
- `tasks.md` links every task to the requirements it covers.

Writing the design first made the pure/DOM split a rule, not an afterthought. That is why 27 tests can run in Node without a browser.

**Property-based testing.** Kiro's IDE-only PBT spec feature wasn't available in Kiro Web. Instead, we wrote a small seeded harness with shrinking ([`test/pbt.js`](test/pbt.js)), because the project has zero dependencies. It runs properties P1–P7: exact ratios, tooth limits, Pareto optimality, the drift round-trip, gear meshing at every angle, and export layouts with no overlaps. On the first run it caught two real mistakes:
1. **A wrong theorem in our own design.** P1 claimed every convergent is a best approximation. The harness shrank a counterexample to x = 17.96, where 18/1 beats the first convergent 17/1. The property only holds from the second convergent on, so we fixed both the spec and the test.
2. **A wrong historical claim in our steering file.** Steering said the Antikythera Mars ratio 133/284 is a semiconvergent. The test showed it is only a mediant, and with the modern period it is less accurate than 96/205. We corrected the steering file, the tests and the lesson.

The solver test also found something we hadn't expected. With no cycle limit, the search finds a Moon train that beats the ancient 254/19, which became the Antikythera mode story. The ancient builders had a reason for 254/19: their calendar dials ran on a 19-year cycle.

**Steering** ([`.kiro/steering/`](.kiro/steering))
- `product.md` and `tech.md` are always included. They cover the audience, "every number must be explainable", zero dependencies, and the rule that only `src/ui/` may touch the DOM.
- `math-reference.md` loads only for math and test files (`fileMatch`). It holds the astronomical constants, checked independently in Python, and the known results the solver must reproduce. Keeping the constants in one checked file stopped the agent from inventing slightly different periods in different places.
- `design-system.md` loads only for UI files. It defines the "raised from the wreck" palette, plus the rule that spooky elements must carry meaning (the ghost pointer means ideal motion, and the red glow means drift).

**Hooks** ([`.kiro/hooks/`](.kiro/hooks), v1 JSON format)
- **Stop:** `scripts/hooks/verify.sh` runs the tests, the type check, and the Kiroween rule checks (LICENSE, `.kiro` not in `.gitignore`, README sections). If anything fails it exits 1, so the agent keeps working instead of saying "done".
- **PreToolUse:** `guard-kiro.sh` blocks any shell command that would add `.kiro` to `.gitignore`, which would disqualify the entry.
- **PostFileSave** (IDE and CLI): re-runs the tests when math, geometry or export code changes. A second hook asks the agent to keep `requirements.md` and `design.md` in sync when the solver changes.

**Custom agent** ([`.kiro/agents/horologist.md`](.kiro/agents/horologist.md)). The horologist is a read-only reviewer for math and history claims. It recomputes ratios in Python with `fractions.Fraction` instead of trusting the JavaScript, and labels each historical claim as established, a reconstruction, or uncertain.

**MCP and Powers.** The Playwright Power drove a real browser to screenshot and check the UI during the build, which caught a clipped logo and missing icon glyphs. Kiro's built-in documentation agent was used to confirm the exact on-disk formats for v1 hooks, V3 agents, steering front matter and specs, so the `.kiro` folder works in the IDE, the CLI and Web.

**What we'd do differently.** Kiro Web's sandbox has no npm registry access. That pushed us to zero dependencies and a home-made PBT harness, which turned out to be a strength: the app will still run in ten years. We would still try the IDE's built-in PBT spec flow next time, to compare.

## Credits and disclosure

- **Antikythera lunar train:** from the Freeth et al. reconstruction (Nature, 2006, and later work).
- **Astronomical periods:** standard mean values, listed in `.kiro/steering/math-reference.md`.
- **Code:** no third-party code or libraries. All of it was written during the Kiroween 2026 submission period.

MIT licensed. See [LICENSE](LICENSE).
