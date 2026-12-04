# Gearwork

**Turn any repeating cycle into gears you can build.**

Enter how often a crank turns and how often a dial should turn. Gearwork finds practical whole-number tooth counts, animates the mechanism, measures its long-term error, and exports an SVG with gears and a mounting plate for a laser cutter.

Built for **Kiroween 2026** in the **Resurrection** category with Kiro.

- **Live app:** https://lenny60.github.io/gearwork/
- **Offline single file:** https://lenny60.github.io/gearwork/gearwork-offline.html
- **Demo video:** _add public YouTube link_

![Gearwork explains the mechanical problem and rediscovers the Antikythera lunar ratio](docs/images/hero.png)

## The problem

Gears only have whole numbers of teeth, but natural cycles rarely divide into neat whole-number ratios. A maker building a clock, calendar, or orrery has to balance several constraints:

- How accurate is the ratio?
- Can the numerator and denominator be split into practical gear sizes?
- How many stages and total teeth are required?
- How long before the dial drifts by a day?
- Can the design be laid out as physical parts?

Gear-ratio calculators exist. Gearwork combines the ratio search with an explanation, an animated mechanism, a visible ideal pointer, plain-language drift, physical limits, and a laser-cut export. Its audience is deliberately narrow: STEM educators, makerspaces, clock and orrery hobbyists, and students learning continued fractions and mechanical computation.

## The resurrection

The Antikythera mechanism was a hand-cranked bronze astronomical computer made around the second century BCE. Its surviving gears encoded lunar, solar, eclipse, and calendar cycles.

For the Moon against the stars, a reconstruction uses:

```text
64/38 × 48/24 × 127/32 = 254/19
```

That is 254 lunar turns during 19 crank years. Gearwork brings the underlying craft into a browser: describe a cycle, constrain the machine, compare compromises, turn the crank, and export the result.

## Try it in 45 seconds

1. Click **Rediscover the ancient Moon gears**.
2. Gearwork receives the Moon's period and the mechanism's 19-year calendar constraint. It independently chooses **254/19**.
3. Click **Load the original 3-stage train** to see the reconstructed 64/38 × 48/24 × 127/32 mechanism.
4. Click **Remove the 19-year limit**. A modern search finds **55/12 × 35/12 = 1925/144**: 114 teeth instead of 333, and a longer drift time.
5. Scroll to **Make it physical** and download the laser-cut SVG.

![Gearwork rediscovers 254/19 with the 19-year constraint](docs/images/ancient-demo.png)

![Without the calendar constraint, Gearwork finds a smaller and more accurate train](docs/images/modern-train.png)

## Features

- Presets for Moon phases, Moon against the stars, Venus, and Mars.
- Custom crank and dial periods in hours, days, years, or fractions.
- 1–3 stage solver with configurable tooth limits and repeat-cycle constraint.
- Pareto filtering: no displayed candidate is both larger and less accurate than another.
- Continued-fraction expansion and convergents.
- Real involute gear outlines with correct center distances and counter-rotation.
- Draggable and keyboard-controlled crank.
- Built pointer versus ideal "ghost" pointer.
- Plain-language drift: for example, "off by 1 day every 189.5 years."
- Five-step guided lesson.
- Shareable design URLs.
- Laser-cut SVG in millimetres with gear outlines, shaft holes, labels, and mounting plate.
- Offline operation, no account, no tracking, no backend, and zero runtime dependencies.

## Run locally

```bash
git clone https://github.com/lenny60/gearwork.git
cd gearwork
python3 -m http.server 8080
# open http://localhost:8080
```

Build a single offline file:

```bash
node scripts/bundle.mjs
# open dist/gearwork.html
```

Validation:

```bash
npm test          # 28 tests, Node 20+, nothing to install
npm run typecheck # requires tsc
```

## Architecture

| Module | Responsibility |
|---|---|
| `src/math/contfrac.js` | Continued fractions, convergents, and semiconvergents |
| `src/math/solver.js` | Fraction candidates, tooth factorisation, and Pareto filtering |
| `src/math/drift.js` | Relative error and plain-language drift |
| `src/geom/gear.js` | Involute spur-gear outlines |
| `src/geom/train.js` | Shaft placement and meshing rotation |
| `src/export/svg.js` | Physical sheet layout and laser-cut SVG |
| `src/ui/` | Browser state, interaction, lesson, and rendering |

For each stage count, the solver considers best rational approximations and nearby fractions, then searches for multipliers that let the numerator and denominator split into practical tooth counts. Results are filtered on accuracy and total teeth.

## Correctness properties

The design spec defines seven properties:

1. Every continued-fraction convergent after the first beats every fraction with an equal or smaller denominator.
2. Every returned train's stated fraction equals its exact tooth-count product.
3. Every tooth count and stage count stays within the selected limits.
4. No returned train is dominated on both error and total teeth.
5. At the reported drift time, accumulated error equals one day.
6. Meshing gears counter-rotate with equal pitch-line speed at every crank angle.
7. Exported part bounding boxes never overlap.

The tests also pin known historical and astronomical ratios, time the default solver, smoke-test the complete UI, and reproduce the invalid-limit bug that previously left the machine area blank.

## What property testing changed

The property-based tests caught mistakes in the design itself:

- The first version claimed every continued-fraction convergent is a best approximation. A generated case around 17.96 showed that 18/1 beats the initial convergent 17/1. The requirement and test were corrected to exclude the first convergent.
- A steering reference called the Mars ratio 133/284 a semiconvergent. Independent calculation showed that it is a mediant and less accurate than 96/205 for the modern period value. The reference and tests were corrected.
- Removing the 19-year constraint revealed that a modern train could beat the reconstructed ancient ratio with fewer teeth. That unexpected result became the central Antikythera demonstration.

## How Kiro was used

Gearwork was built in **Kiro Web** in one Vibe-mode session.

### Spec-driven start

Before the solver and UI were implemented, I wrote:

- 8 EARS-style requirements in `.kiro/specs/gear-train-solver/requirements.md`
- a design with algorithms, module boundaries, and properties P1–P7
- an implementation task list linked to those requirements

The pure/DOM separation from the design is why the math, geometry, export, and property tests run in Node without a browser.

### Steering

The repository contains:

- `product.md`: audience, product rules, and honest drift language
- `tech.md`: zero-dependency architecture and pure-module boundaries
- `math-reference.md`: independently checked periods and known ratios
- `design-system.md`: visual rules, accessibility, and the meaningful ghost pointer

The active Kiro workspace was the parent directory containing multiple projects, so these repository steering files were not automatically loaded as project steering during the initial build. Their rules were written first and followed manually while implementing the project.

### Property-based testing

Kiro Web did not expose the IDE's built-in PBT spec flow, so Kiro created a small seeded harness with shrinking in `test/pbt.js`. It exercises P1–P7 without external packages.

### Hooks and custom agent

The repository includes verification, `.kiro` protection, test-on-save, and spec-synchronization hooks, plus a read-only `horologist` agent that independently recomputes ratios and classifies historical claims.

Because the session workspace was above the repository, these repository-level hooks and the custom agent did not run automatically during the initial build. The verification script and tests were executed directly, and the configurations are committed for future sessions opened at the repository root.

### Power and sub-agent use

The Playwright Power ran Gearwork in a real browser, tested the Antikythera journey, checked desktop and mobile layouts, and verified the SVG download. It caught a clipped logo, unsupported icon glyphs, and the confusing empty state for impossible tooth limits.

Kiro's documentation sub-agent verified current formats for specs, steering, v1 hooks, and V3 custom agents.

Only Kiro Web was used; Kiro IDE, CLI, and Crew were not used.

## Limitations

- The laser-cut SVG has been checked geometrically but not cut on a physical machine.
- The historical train is based on a published reconstruction, not a claim that every detail of the original mechanism is known.
- Gearwork creates planar external spur-gear trains; it does not model planetary or differential gearing.
- Astronomical presets use mean periods and are educational, not ephemeris predictions.

## Credits and disclosure

- The Antikythera lunar train follows the Freeth et al. reconstruction.
- Astronomical period values are listed in `.kiro/steering/math-reference.md`.
- All project code and samples were written during the Kiroween 2026 submission period.
- No third-party runtime libraries, starter templates, or copied source code are used.

MIT licensed. See [LICENSE](LICENSE).
