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
I built it in Kiro Web, starting from a spec, not code.
- **Requirements first.** I wrote eight requirements in EARS form ("WHEN the user enters… THE SYSTEM SHALL…").
- **Correctness properties in the design.** The design listed seven properties, for example "every returned train's tooth product equals its stated fraction" and "meshing gears interlock at every crank angle".
- **Property-based tests proved my own spec wrong, twice.** The sandbox had no npm access, so Gearwork has zero dependencies and a 100-line seeded test harness with shrinking.
  - My design claimed every continued-fraction convergent is a best approximation. The harness shrank a counterexample to 17.96: 18/1 beats 17/1. The theorem only holds from the second convergent on.
  - My steering file said the Antikythera Mars ratio 133/284 is a semiconvergent. It isn't, and with modern values a smaller fraction beats it.

  Both errors would have reached the lesson text without those tests.
- **Steering kept the numbers honest.** One steering file holds every astronomical constant, checked in Python, and loads only when math or test files are open. Another holds the design rules ("spooky elements must carry meaning").
- **Hooks decide when I'm done.** A Stop hook runs the tests, the type check and the hackathon rule checks. If anything fails, the agent keeps working. Another hook blocks any attempt to add `.kiro` to `.gitignore`.
- **A custom "horologist" agent** reviews math and history claims by recomputing them independently.

## Try it
- App: https://lenny60.github.io/gearwork/
- Code (MIT): https://github.com/lenny60/gearwork

#KiroweenHackathon26
