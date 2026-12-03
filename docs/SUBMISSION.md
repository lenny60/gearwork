# Kiroween 2026 submission kit

Fill in the Devpost form from this file. Deadline: **Dec 4, 2026, 2:00 PM PT** (3:00 AM Dec 5 in Pakistan). Save a draft early.

## Form fields

| Field | Value |
|---|---|
| Category | Resurrection |
| Bonus prizes | Bonus Blog Prize, Social Blitz (only if you post), Best Ghost of Kiroween Past (**only if you registered for Kiroween 2025**). Not Student: you are not currently enrolled. |
| App URL | https://lenny60.github.io/gearwork/ |
| Repo URL | https://github.com/lenny60/gearwork |
| Login | None needed |
| Video | YouTube link (public) |

## Tagline (one line)
Raise a 2,000-year-old computer from the wreck: type any cycle, get gears that keep it.

## Text description
Gearwork brings back the craft behind the Antikythera mechanism, the ancient Greek bronze computer that turned a hand crank into the motion of the Moon and planets. Its builders had to turn awkward astronomical ratios into whole numbers of gear teeth. Gearwork does the same for any cycle.

You type a crank period and a dial period. Gearwork expands the ratio as a continued fraction and searches for 1–3 stage gear trains within your tooth limits. It shows only Pareto-optimal options, so none is both less accurate and bigger than another. Pick one and the train animates with real involute teeth. A ghost pointer shows where a perfect mechanism would point, and a drift meter says in plain words how wrong yours is ("off by 1 day every 189.5 years").

Antikythera mode shows the method works. Given only the Moon's motion and a 19-year limit (the ancient calendar cycle), the solver rediscovers 254/19, the ratio found in the bronze. You can load the original 64/38 × 48/24 × 127/32 train. Then remove the limit, and a modern search finds a more accurate train with 114 teeth instead of 333.

When you are happy with a train, export a laser-cut SVG in millimetres with every gear, the shaft holes and a mounting plate. A five-step lesson guides students through the history and the math. The app runs offline, needs no account, and has zero dependencies.

**Who it's for:** STEM teachers and students, makers with a laser cutter, and clock and orrery hobbyists.

## How Kiro was used
Paste the "How Kiro was used" section from the README.

## Video script (target 2:40)

| Time | Show | Say |
|---|---|---|
| 0:00–0:15 | Title, slow gears | "In 1901 divers pulled a lump of corroded bronze from a Roman-era wreck. Inside was a computer." |
| 0:15–0:35 | Lesson step 1, original train turning | "One crank turn was one year. Its builders had to fake the Moon's 13.368 laps a year with whole gear teeth." |
| 0:35–1:05 | Click Antikythera mode, continued-fraction table highlights 254/19 | "Gearwork uses continued fractions. Told only the Moon's motion and a 19-year cycle, it rediscovers 254/19, the same ratio in the bronze." |
| 1:05–1:30 | Load the original train, drag the crank, speed 100 turns/s, drift meter turns red | "The ghost pointer is the real Moon. After about 190 years the ancient gears are a day off." |
| 1:30–1:50 | Remove the 19-year limit | "Remove the calendar limit and a modern search beats it: 114 teeth instead of 333, and more accurate." |
| 1:50–2:15 | Type a custom cycle (for example 1 day → 7 days, or Venus), pick a train, export SVG, open the file | "Any cycle works. Export a laser-cut file with gears, shaft holes and the mounting plate." |
| 2:15–2:40 | Repo: .kiro folder, a failing property test from the README story | "Built with Kiro: a spec with seven correctness properties, steering, hooks that block 'done' until tests pass, and property tests that caught two of our own mistakes." |

Record at 1280×720 or higher. Use no copyrighted music (silence or a royalty-free track you have rights to).

## Blog post
Draft: `docs/BLOG.md`. Publish it under your own name on dev.to, Medium or Hashnode **before the deadline**. It must say it was written for Kiroween 2026.

## Social post (Social Blitz)
The Kiro team judges "original thoughts vs AI writing", so **write this yourself**. The post must **start** with `#KiroweenHackathon26`. Answer these in your own words, 2–4 sentences total:
1. What is your favorite thing about Kiro from this build?
2. What did you do differently because of it (for example, writing the spec first, or letting tests decide when you're done)?
3. One surprising moment (for example, a property test proving your own design wrong).

Add a screenshot or a short screen recording of the gears. Post from an account whose name matches your Devpost profile.
