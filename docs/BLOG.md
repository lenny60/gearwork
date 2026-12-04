# Rebuilding a 2,000-year-old computer with continued fractions and Kiro

*Written as part of the Kiroween 2026 hackathon.*

> Draft. Edit it into your own voice before publishing: add what you personally found hard, surprising or fun.

In 1901, divers working a Roman-era shipwreck off the Greek island of Antikythera brought up lumps of corroded bronze. More than a century of X-rays and reconstruction later, we know it was a hand-cranked computer. One turn of the crank was one year, and its dials tracked the Moon, the Sun, eclipses and the calendar.

The hard part for its builders wasn't the bronze. It was the numbers. The Moon goes around the sky about 13.368 times a year, and gears only have whole teeth. The builders needed a fraction close to 13.368 whose top and bottom could be split into tooth counts they could cut by hand. They used 254/19, built as 64/38 × 48/24 × 127/32.

For Kiroween's Resurrection category I built **Gearwork**, which brings that craft back for any cycle.

## What it does
You type two periods, for example "one crank turn = 1 year" and "one dial turn = 27.32 days". Gearwork then:
- expands the ratio as a continued fraction
- searches for gear trains within your tooth limits
- animates the one you pick, with a ghost pointer showing where a perfect mechanism would point
- tells you in plain words how far it drifts
- exports a laser-cut SVG

My favorite moment: limited to a 19-year cycle, the solver rediscovers 254/19 by itself. Remove the limit and it finds a more accurate Moon train with 114 teeth instead of the original's 333. The ancient builders weren't wrong, though. Their calendar dials ran on the same 19-year cycle, so the Moon gearing had to repeat every 19 turns.

## How I built it with Kiro
I built it in Kiro Web, starting from a spec rather than code.
- **Requirements first.** I wrote eight requirements in EARS form ("WHEN the user enters… THE SYSTEM SHALL…").
- **Correctness properties in the design.** The design listed seven properties, including exact tooth products, Pareto filtering, gear meshing, drift, and non-overlapping exports.
- **Property-based tests proved my own spec wrong, twice.** The sandbox had no npm access, so Kiro created a small seeded harness with shrinking.
  - My design claimed every continued-fraction convergent is a best approximation. The harness shrank a counterexample to 17.96: 18/1 beats 17/1. The statement only holds from the second convergent on.
  - My math reference called the Antikythera Mars ratio 133/284 a semiconvergent. It is a mediant, and with the modern period value 96/205 is more accurate.
- **The tests found the demo story.** Without a 19-year constraint, the solver found a smaller and more accurate Moon train. That unexpected result became the comparison between ancient constraints and a modern search.
- **Kiro configuration.** The repository contains product, technical, mathematical, and design steering; verification and test hooks; and a read-only horologist agent configuration. Because my Kiro workspace was the parent folder containing multiple projects, these repository-level configurations did not run automatically during the initial build. I followed their written rules and ran the same tests and verification scripts directly.
- **Playwright Power.** Kiro used Playwright to test the real browser flow, screenshots, responsive layout, invalid-limit recovery, and SVG download.
- **Documentation sub-agent.** It verified current Kiro file formats for the committed `.kiro` directory.

## Try it
- App: https://lenny60.github.io/gearwork/
- Code (MIT): https://github.com/lenny60/gearwork

#KiroweenHackathon26
