// Reference periods. Values come from .kiro/steering/math-reference.md.

export const YEAR = 365.24219;

/**
 * @typedef {{ id: string, name: string, crankDays: number, targetDays: number, crankLabel: string, targetLabel: string, blurb: string }} Preset
 * @type {Preset[]}
 */
export const PRESETS = [
  {
    id: 'moon',
    name: 'Moon phases',
    crankDays: YEAR,
    targetDays: 29.530589,
    crankLabel: '1 year',
    targetLabel: '1 synodic month',
    blurb: 'New moon to new moon. Greek astronomers knew 235 of these fit into 19 years (the Metonic cycle).',
  },
  {
    id: 'sidereal',
    name: 'Moon vs stars',
    crankDays: YEAR,
    targetDays: 27.321661,
    crankLabel: '1 year',
    targetLabel: '1 sidereal month',
    blurb: 'The Moon’s lap around the sky. The Antikythera mechanism drove it with 254 turns in 19 years.',
  },
  {
    id: 'venus',
    name: 'Venus',
    crankDays: YEAR,
    targetDays: 583.924,
    crankLabel: '1 year',
    targetLabel: '1 synodic period',
    blurb: 'Venus returns to the same place relative to the Sun about 5 times every 8 years.',
  },
  {
    id: 'mars',
    name: 'Mars',
    crankDays: YEAR,
    targetDays: 779.94,
    crankLabel: '1 year',
    targetLabel: '1 synodic period',
    blurb: 'The mechanism’s Mars dial is thought to use 133 synodic periods in 284 years.',
  },
];

/** The lunar train from the Freeth et al. reconstruction: 64/38 × 48/24 × 127/32 = 254/19. */
export const ANTIKYTHERA_LUNAR_TRAIN = [
  { driver: 64, driven: 38 },
  { driver: 48, driven: 24 },
  { driver: 127, driven: 32 },
];

export const UNITS = /** @type {const} */ ({ hours: 1 / 24, days: 1, years: YEAR });
