// Five-step guided lesson that drives the app (Req 8.1).

/**
 * @typedef {{
 *   antikytheraMode: () => void,
 *   loadOriginal: () => void,
 *   removeLimit: () => void,
 *   applyPreset: (id: string) => void,
 *   play: (speed: number) => void,
 *   pause: () => void,
 *   reset: () => void
 * }} LessonApi
 */

/** @type {{ title: string, body: string, enter: (api: LessonApi) => void }[]} */
export const STEPS = [
  {
    title: 'A computer from a shipwreck',
    body: 'In 1901, divers off the Greek island of Antikythera pulled corroded bronze lumps from a Roman-era wreck. Inside were about 30 surviving gears. One turn of its hand crank was one year, and its dials showed the Moon, the Sun, eclipses and the calendar. This is its Moon gearing, turning.',
    enter: (api) => { api.loadOriginal(); api.reset(); api.play(0.25); },
  },
  {
    title: 'The awkward number',
    body: 'The Moon goes around the sky about 13.368 times a year. Gears only have whole teeth, so no pair of gears gives 13.368 exactly. The builders needed a fraction that is close to it and whose top and bottom split into tooth counts they could cut.',
    enter: (api) => { api.pause(); api.antikytheraMode(); },
  },
  {
    title: 'Continued fractions find the good fractions',
    body: 'Look at the table on the right. The continued fraction of 13.368 gives a ladder of ever-better fractions: 27/2, 40/3, 107/8, 147/11, 254/19. Allowed to repeat only every 19 years (their calendar cycle), the solver picks 254/19, the same ratio found in the bronze.',
    enter: (api) => { api.antikytheraMode(); },
  },
  {
    title: 'Gears multiply',
    body: 'A gear pair turns in the ratio of its teeth, and pairs in a row multiply: 64/38 × 48/24 × 127/32 = 254/19. Each meshing gear turns the opposite way. Drag the crank handle, or focus the machine and press the arrow keys.',
    enter: (api) => { api.pause(); api.loadOriginal(); },
  },
  {
    title: 'The ghost in the machine',
    body: 'The dashed ghost pointer is the real Moon. At 100 years a second, watch the bronze pointer slowly fall out of step: the drift meter turns red after about 190 years. Then remove the 19-year limit and see what a modern search can do, or type your own cycle.',
    enter: (api) => { api.loadOriginal(); api.reset(); api.play(100); },
  },
];

/** @param {LessonApi} api */
export function createLesson(api) {
  const box = /** @type {HTMLElement} */ (document.getElementById('lesson'));
  const title = /** @type {HTMLElement} */ (document.getElementById('lesson-title'));
  const body = /** @type {HTMLElement} */ (document.getElementById('lesson-body'));
  const count = /** @type {HTMLElement} */ (document.getElementById('lesson-count'));
  const back = /** @type {HTMLButtonElement} */ (document.getElementById('lesson-back'));
  const next = /** @type {HTMLButtonElement} */ (document.getElementById('lesson-next'));
  const close = /** @type {HTMLButtonElement} */ (document.getElementById('lesson-close'));
  let index = 0;

  /** @param {number} i */
  function show(i) {
    index = Math.max(0, Math.min(STEPS.length - 1, i));
    const step = STEPS[index];
    count.textContent = `Lesson ${index + 1} of ${STEPS.length}`;
    title.textContent = step.title;
    body.textContent = step.body;
    back.disabled = index === 0;
    next.textContent = index === STEPS.length - 1 ? 'Finish' : 'Next';
    step.enter(api);
  }

  back.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => (index === STEPS.length - 1 ? hide() : show(index + 1)));
  close.addEventListener('click', hide);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) hide(); });

  function hide() {
    box.hidden = true;
  }

  return {
    /** @param {number} i */
    open(i) {
      box.hidden = false;
      show(i);
      next.focus();
    },
  };
}
