# Gearwork — Kiroween 2026 submission kit

Deadline: **Dec 4, 2026, 2:00 PM PT** (3:00 AM Dec 5 in Pakistan).

## Form fields

| Field | Value |
|---|---|
| Category | Resurrection |
| App | https://lenny60.github.io/gearwork/ |
| Repository | https://github.com/lenny60/gearwork |
| Credentials | None |
| Bonus prizes | Blog and Social Blitz only if separate qualifying links are published for this project |

## Elevator pitch

```text
Turn any repeating cycle into gears you can build. Gearwork finds practical tooth counts, animates the mechanism, measures its drift, and exports a laser-cut SVG.
```

## Description

Gearwork resurrects the craft behind the Antikythera mechanism, a 2,000-year-old hand-cranked astronomical computer. Its builders had to approximate awkward natural cycles using gears with whole numbers of teeth. Gearwork does the same for any repeating cycle.

Enter how often a crank turns and how often a dial should turn. Gearwork finds practical 1–3 stage gear trains within your tooth limits and shows only Pareto-optimal candidates: none is both larger and less accurate than another. Turn the crank to watch real involute gears mesh. A second "perfect" pointer makes accumulated error visible, while the drift meter explains accuracy in plain language.

The one-click Antikythera demonstration gives Gearwork the Moon's motion against the stars and the mechanism's 19-year calendar constraint. It independently chooses 254/19, the ratio used in a published reconstruction of the ancient lunar train. Load the reconstructed 64/38 × 48/24 × 127/32 train, then remove the calendar constraint: a modern search finds 55/12 × 35/12 = 1925/144, using 114 teeth instead of 333 with a longer drift time. This does not prove the ancient design was inferior; its other calendar dials needed the shared 19-year cycle.

The selected mechanism can be shared by URL or exported as a millimetre-scale SVG containing involute gear outlines, shaft holes, labels, and a mounting plate at the correct center distances.

**Audience:** STEM educators and students, makerspaces, laser-cutter users, clock and orrery hobbyists.

**Limitations:** the SVG has been checked geometrically but not cut on a physical machine. Presets use mean astronomical periods and are educational rather than ephemeris predictions.

## Testing instructions

No login is required.

1. Click **Rediscover the ancient Moon gears**.
2. Confirm the banner says **Rediscovered: 254/19**.
3. Click **Load the original 3-stage train**.
4. Drag the green crank handle or press Play.
5. Click **Remove the 19-year limit** and compare the 114-tooth modern train with the 333-tooth reconstructed train.
6. Scroll to **Make it physical** and click **Download laser-cut SVG**.
7. For a custom design, enter any crank and dial periods, choose tooth limits, select a candidate, and copy the design link.

## Kiro technology requirement

Gearwork was built in Kiro Web in one Vibe-mode session. It began with eight EARS-style requirements, an architecture and algorithm design, seven correctness properties, and linked tasks. A seeded zero-dependency property-testing harness checks fraction accuracy, exact tooth ratios, physical limits, Pareto filtering, drift, mesh kinematics, and non-overlapping exports. The tests caught two errors in the original design and turned an unexpected solver result into the central demo.

The repository contains product, technical, mathematical, and design-system steering; verification and synchronization hooks; and a read-only horologist agent configuration. Because the active workspace was the parent directory containing multiple projects, those repository-level hooks, steering files, and custom agent did not automatically run during the initial build. Their rules were followed manually, and tests and verification scripts were executed directly.

The Playwright Power tested the full browser experience and SVG download. Kiro's documentation sub-agent verified the current formats for specs, steering, hooks, and custom agents. Only Kiro Web was used; IDE, CLI, and Crew were not used.

## Pre-existing work disclosure

Gearwork is a new project created during the Kiroween 2026 submission period. It uses no third-party runtime libraries, starter templates, or copied source code. The astronomical constants and reconstructed Antikythera lunar ratio are reference data documented in the repository. All application, test, and visual code was created for this project.

# Video script — target 2:35

| Time | Show | Narration |
|---|---|---|
| 0:00–0:18 | Hero and 254/19 evidence | "Gears only have whole numbers of teeth, but the Moon does not move in a neat whole-number ratio. Gearwork turns repeating cycles into mechanisms a maker can inspect and cut." |
| 0:18–0:38 | Click Rediscover the ancient Moon gears | "Given the Moon's period and the ancient mechanism's 19-year calendar constraint, Gearwork independently chooses 254 over 19: the ratio found in a published reconstruction of the Antikythera lunar train." |
| 0:38–1:00 | Show moving solver train, dial and highlighted inputs | "Every visible gear has a real tooth count. The bronze pointer is the built mechanism. The pale pointer is the perfect target, so error becomes visible instead of being hidden in a decimal." |
| 1:00–1:22 | Load original three-stage train and turn crank | "The reconstructed train multiplies 64 over 38, 48 over 24, and 127 over 32 to produce exactly 254 over 19. Its pointer drifts by one day in about 189 years." |
| 1:22–1:45 | Remove 19-year limit; show new gears and banner | "Remove the shared calendar constraint and the search finds a smaller, more accurate train: 114 total teeth instead of 333, and one day of drift in about 212 years. The ancient builders still needed the 19-year cycle for their other dials." |
| 1:45–2:04 | Select Moon phases or Venus, show candidates | "For any custom cycle, Gearwork compares practical mechanisms by stage count, total teeth, accuracy, and long-term drift. No displayed candidate is both larger and less accurate than another." |
| 2:04–2:20 | Expand math card and show highlighted convergent | "Continued fractions explain where unusually good ratios come from, turning the mechanism into a lesson instead of a black-box calculator." |
| 2:20–2:35 | Export SVG, briefly show downloaded file | "Finally, Gearwork exports involute gears, shaft holes, labels, and a mounting plate as a laser-cut SVG. The ancient calculation becomes a physical design." |
| 2:35–2:52 | Show `.kiro` spec and tests | "I built Gearwork in Kiro Web from eight requirements and seven correctness properties. Property tests corrected two mistakes in the original design, and Playwright tested the full browser workflow." |

End before 3:00. Use silence or music you are licensed to use.

## Project media screenshots

Upload these from `docs/images/`:

- `hero.png`
- `ancient-demo.png`
- `modern-train.png`

## Blog and Social Blitz

A separate Gearwork blog and social post are required if entering those bonus categories with this submission. The social post must begin with `#KiroweenHackathon26` and should be written in your own words. The blog must be public, on a third-party platform, published during the submission period, and mention Kiroween 2026.

## Built-with tags

```text
JavaScript
HTML
CSS
SVG
Node.js
ContinuedFractions
ComputationalGeometry
InvoluteGears
LaserCutting
PropertyBasedTesting
KiroWeb
KiroSpecs
KiroSteering
KiroHooks
KiroPowers
Playwright
GitHubPages
```

## About the project sections

### Inspiration

The Antikythera mechanism was a hand-cranked bronze astronomical computer made around the second century BCE. Its builders encoded awkward natural cycles using gears that could only have whole numbers of teeth. Gearwork asks what that craft looks like when continued fractions, interactive SVG, property testing, and laser cutters are available in a browser.

### What it does

Gearwork converts any pair of repeating periods into practical 1–3 stage gear trains. It compares accuracy and size, animates real involute gears, shows the ideal motion beside the built motion, reports long-term drift, shares designs by URL, teaches the continued-fraction method, and exports a physical SVG with gears and mounting holes.

### How we built it

I built Gearwork in Kiro Web from eight EARS requirements, an algorithm design, seven correctness properties, and linked tasks. The application uses dependency-free JavaScript, HTML, and SVG. Pure modules handle continued fractions, exact train ratios, factorisation, Pareto filtering, drift, involute geometry, train placement, and laser-cut sheet layout. The UI is the only browser-dependent layer.

### Challenges we ran into

The solver had to find accurate fractions that also factor into practical tooth counts; a mathematically excellent fraction is useless if it cannot become gears within the limits. Involute geometry and mesh phase had to stay correct for every crank angle. Exported parts had to avoid overlap. The first interface also hid impossible tooth-limit errors and appeared blank, so the machine now explains the physical conflict and offers a one-click reset.

### Accomplishments that we're proud of

- The Antikythera demo independently rediscovers 254/19 under the ancient 19-year constraint.
- Removing the constraint finds a 114-tooth train that is more accurate than the 333-tooth reconstruction for the chosen mean period.
- Seven property-based invariants cover ratios, limits, Pareto optimality, drift, meshing, and export layout.
- Property tests corrected two mistakes in the original mathematical design.
- The exported SVG contains involute gear outlines, bores, labels, and a correctly spaced mounting plate.
- All 28 automated tests pass with zero runtime dependencies.

### What we learned

The best rational approximation is not automatically the best physical mechanism. Mechanical design adds factorisation, tooth limits, stage count, and shared-cycle constraints. I also learned why the ancient 254/19 choice remains meaningful even when a modern unrestricted search finds a smaller train: the original mechanism needed multiple dials to share the same 19-year calendar cycle.

### What's next for Gearwork

Future work could validate exported parts on a physical laser cutter, add planetary and differential trains, support backlash and material tolerances, provide printable assembly instructions, add more historical mechanisms, and compare mean-cycle designs with time-varying astronomical data.
