---
inclusion: fileMatch
fileMatchPattern: ["src/math/**", "src/presets.js", "test/**"]
---

# Astronomical and gear reference values

Use these values for presets and tests. Do not invent new constants without a source. All values were checked with an independent Python script (`fractions.Fraction`) before being written here.

| Quantity | Value (days) | Note |
|---|---|---|
| Tropical year | 365.24219 | Crank period for all sky presets |
| Synodic month (new moon to new moon) | 29.530589 | Metonic: 235 synodic months ≈ 19 years |
| Sidereal month | 27.321661 | Antikythera lunar train: 254 sidereal months ≈ 19 years |
| Venus synodic period | 583.924 | 5 synodic periods ≈ 8 years |
| Mars synodic period | 779.94 | Antikythera Mars relation: 133 synodic periods ≈ 284 years |

## Known results the solver must reproduce (used as tests)
- Year → synodic month: R = 12.368266, continued fraction [12; 2, 1, 2, 1, 1, 17, …], convergents 12, 25/2, 37/3, 99/8, 136/11, **235/19**, 4131/334. Drift of 235/19 ≈ 1 day per 218.9 years.
- Year → sidereal month: R = 13.368228, continued fraction [13; 2, 1, 2, 1, 1, 13, …], convergents 13, 27/2, 40/3, 107/8, 147/11, **254/19**, 3449/258. Drift of 254/19 ≈ 1 day per 189.5 years.
- Antikythera lunar train (Freeth et al. reconstruction): 64/38 × 48/24 × 127/32 = 254/19 exactly.
- Year → Venus synodic: R = 0.625496, convergents …, 2/3, **5/8**, 157/251.
- Year → Mars synodic: R = 0.468295, convergents …, 37/79, 96/205. **133/284** is the mediant of 37/79 and 96/205, but with the modern period it is *less* accurate than 96/205, so it is not a best approximation. (Corrected after a failing test: an earlier version of this file called it a semiconvergent.)
- Sidereal month without a cycle limit: the solver finds 55/12 × 35/12 = 1925/144 (114 teeth) which is more accurate than the ancient 254/19 train (333 teeth). With `maxCycle: 19` (the mechanism's 19-year calendar), the best train is 254/19.
- Only convergents from index 1 onward are best approximations. floor(x) is not (x = 17.96: 18/1 beats 17/1).

## Drift definition
For true ratio R (target turns per crank turn) and gear ratio r, the dial is off by one day of elapsed time after `1 / |r / R − 1|` days. Report it in years by dividing by 365.24219.
