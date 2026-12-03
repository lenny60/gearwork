# Requirements: Gearwork gear-train computer

## Introduction
Gearwork turns any pair of periods (a crank period and a target period) into a working gear train, the way the builders of the Antikythera mechanism turned astronomical cycles into bronze. It finds tooth counts with continued fractions, animates the train, reports drift, and exports a laser-cut SVG.

## Glossary
- **Crank period**: time represented by one full turn of the input crank (default: one tropical year).
- **Target period**: time for one full turn of the output dial.
- **Target ratio R**: crank period ÷ target period (output turns per crank turn).
- **Stage**: one driver gear meshing with one driven gear. A compound train multiplies stage ratios.
- **Ghost pointer**: a translucent pointer showing where a perfect mechanism would point.

## Requirement 1: Ratio input
**User story:** As a learner, I want to type any two periods so that I can build a mechanism for a cycle I care about.

1. WHEN the user enters a crank period and a target period greater than zero THE SYSTEM SHALL compute R = crank period ÷ target period.
2. WHEN the user enters a period that is not a positive finite number THE SYSTEM SHALL show an error message next to the field and keep the last valid train on screen.
3. THE SYSTEM SHALL accept periods in days, hours, or years and convert them to days.
4. WHEN the user selects a preset (synodic month, sidereal month, Venus, Mars) THE SYSTEM SHALL fill both periods from the reference table.

## Requirement 2: Continued-fraction analysis
**User story:** As a teacher, I want to see the continued fraction of R so that I can explain where good ratios come from.

1. THE SYSTEM SHALL display the first terms of the continued fraction of R and its convergents with their errors.
2. THE SYSTEM SHALL generate best rational approximations including semiconvergents.
3. WHEN a convergent is used by the chosen gear train THE SYSTEM SHALL highlight it.

## Requirement 3: Gear-train solver
**User story:** As a maker, I want tooth counts that I can actually cut so that the mechanism can be built.

1. THE SYSTEM SHALL search for trains of 1 to 3 stages whose tooth counts all lie within user limits (default 12 to 150 teeth).
2. THE SYSTEM SHALL return only Pareto-optimal trains: no returned train may be both less accurate and use more total teeth than another returned train.
3. THE SYSTEM SHALL compute each train's ratio exactly as a fraction in lowest terms.
4. WHEN no train exists within the limits THE SYSTEM SHALL say so and suggest widening the tooth limits or adding a stage.
5. THE SYSTEM SHALL finish a search with default limits in under 500 ms on a mid-range laptop.

## Requirement 4: Drift meter
**User story:** As a user, I want to know how wrong my mechanism is in plain words so that I can judge whether it is good enough.

1. THE SYSTEM SHALL report drift as "off by one day every N years" using N = 1 / |r/R − 1| ÷ 365.24219.
2. WHEN the gear ratio equals R exactly THE SYSTEM SHALL report "no drift".
3. WHILE the simulation runs THE SYSTEM SHALL show the accumulated error in days at the current simulated time.

## Requirement 5: Animated mechanism
**User story:** As a learner, I want to turn a crank and watch the gears so that the ratio becomes something I can see.

1. THE SYSTEM SHALL draw every gear with involute teeth at a shared module so that meshing gears interlock.
2. WHEN the user drags the crank or presses the arrow keys THE SYSTEM SHALL rotate the train, with each meshing gear turning in the opposite direction at the stage ratio.
3. THE SYSTEM SHALL draw the output dial with a real pointer and a ghost pointer showing the ideal position.
4. WHEN the user presses Play THE SYSTEM SHALL advance simulated time at a user-selected speed.
5. WHERE the user has requested reduced motion THE SYSTEM SHALL not auto-play.

## Requirement 6: Antikythera mode
**User story:** As a teacher, I want the app to rediscover the ancient ratio so that students see the method works.

1. WHEN the user starts Antikythera mode THE SYSTEM SHALL set the crank to one tropical year, the target to one sidereal month, and limit the cycle to 19 crank turns (the mechanism's 19-year calendar).
2. THE SYSTEM SHALL step through the convergents and stop at 254/19, explaining that the original mechanism used 64/38 × 48/24 × 127/32.
3. THE SYSTEM SHALL let the user load the original three-stage train and compare its drift with the solver's train.
4. WHEN the cycle limit is removed THE SYSTEM SHALL show that a modern search finds a more accurate train with fewer teeth, and explain that the ancient builders also needed the 19-year cycle for their calendar dials.

## Requirement 7: Laser-cut export
**User story:** As a maker, I want a file I can send to a laser cutter so that the mechanism becomes physical.

1. WHEN the user exports THE SYSTEM SHALL produce an SVG in millimetres with every gear outline, a shaft hole, and a mounting plate with holes at the correct center distances.
2. THE SYSTEM SHALL draw cut lines as 0.1 mm red strokes and engrave labels as blue strokes.
3. THE SYSTEM SHALL lay out parts without overlap.

## Requirement 8: Lesson and sharing
1. THE SYSTEM SHALL provide a five-step guided lesson that drives the app state (history, the ratio problem, continued fractions, gear multiplication, drift).
2. THE SYSTEM SHALL encode the current inputs in the URL so that a link reproduces the same mechanism.
3. THE SYSTEM SHALL work offline with no account and no network requests.
