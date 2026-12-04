// Gearwork UI. The only module allowed to touch the DOM (see .kiro/steering/tech.md).
import { continuedFraction, convergents, reduce } from '../math/contfrac.js';
import { solveTrains, trainRatio, DEFAULT_LIMITS } from '../math/solver.js';
import { driftReport, accumulatedErrorDays, formatDuration } from '../math/drift.js';
import { gearOutline, gearRadii, pathData } from '../geom/gear.js';
import { layoutTrain, layoutBounds, shaftAngles } from '../geom/train.js';
import { exportLayout, exportSvg } from '../export/svg.js';
import { PRESETS, UNITS, ANTIKYTHERA_LUNAR_TRAIN } from '../presets.js';
import { createLesson } from './lesson.js';

/** @typedef {import('../math/solver.js').Train} Train */
/** @typedef {import('../math/solver.js').Stage} Stage */
/** @typedef {{ stages: Stage[], p: number, q: number, original: boolean, fromConvergent: boolean, totalTeeth: number, error: number }} Current */

const SVG_NS = 'http://www.w3.org/2000/svg';
const TAU = Math.PI * 2;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Count a value up without obscuring it for reduced-motion users. @param {HTMLElement} node @param {number} target @param {(n: number) => string} format */
function animateNumber(node, target, format) {
  if (reducedMotion) { node.textContent = format(target); return; }
  const start = performance.now();
  const tick = (/** @type {number} */ now) => {
    const p = Math.min(1, (now - start) / 800);
    const eased = 1 - Math.pow(1 - p, 3);
    node.textContent = format(target * eased);
    if (p < 1) requestAnimationFrame(tick);
  };
  node.textContent = format(0);
  requestAnimationFrame(tick);
}

function animateHeroEvidence() {
  animateNumber(/** @type {HTMLElement} */ (el('hero-motion')), 13.368228, (n) => n.toFixed(6));
  animateNumber(/** @type {HTMLElement} */ (el('hero-drift')), 189.5, (n) => `1 day / ${n.toFixed(1)} years`);
}
const ORIGINAL_TEETH = ANTIKYTHERA_LUNAR_TRAIN.reduce((n, s) => n + s.driver + s.driven, 0);

/** @param {string} id */
function el(id) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node;
}
const input = (/** @type {string} */ id) => /** @type {HTMLInputElement} */ (el(id));
const select = (/** @type {string} */ id) => /** @type {HTMLSelectElement} */ (el(id));

/**
 * @param {string} tag
 * @param {Record<string, string | number>} [attrs]
 * @param {Element} [parent]
 */
function svgEl(tag, attrs = {}, parent) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (parent) parent.appendChild(node);
  return node;
}

// ---------------------------------------------------------------- state

const state = {
  presetId: /** @type {string | null} */ ('moon'),
  R: NaN,
  crankDays: NaN,
  targetDays: NaN,
  trains: /** @type {Train[]} */ ([]),
  current: /** @type {Current | null} */ (null),
  showOriginal: false,
  crank: 0, // radians; one turn = one crank period
  playing: false,
  speed: 1, // crank turns per second
  lastFrame: 0,
  antikythera: false,
};

/** @type {{ layout: ReturnType<typeof layoutTrain>, rotors: { node: SVGGElement, shaft: number }[], crankArm: SVGGElement, period: number } | null} */
let machine = null;

// ---------------------------------------------------------------- inputs

function fillUnitSelects() {
  for (const id of ['crank-unit', 'target-unit']) {
    const s = select(id);
    for (const u of Object.keys(UNITS)) {
      const o = document.createElement('option');
      o.value = u;
      o.textContent = u;
      s.appendChild(o);
    }
  }
}

function renderPresets() {
  const box = el('presets');
  box.replaceChildren();
  for (const p of PRESETS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = p.name;
    b.setAttribute('aria-pressed', String(state.presetId === p.id));
    b.addEventListener('click', () => {
      setAntikythera(false);
      applyPreset(p.id);
      recompute();
    });
    box.appendChild(b);
  }
  const p = PRESETS.find((x) => x.id === state.presetId);
  el('preset-blurb').textContent = p ? p.blurb : 'Custom cycle.';
}

/** @param {string} id */
function applyPreset(id) {
  const p = PRESETS.find((x) => x.id === id);
  if (!p) return;
  state.presetId = id;
  input('crank-value').value = '1';
  select('crank-unit').value = 'years';
  input('target-value').value = String(p.targetDays);
  select('target-unit').value = 'days';
  state.showOriginal = false;
  renderPresets();
}

/**
 * @param {string} raw
 * @returns {number}
 */
function parsePositive(raw) {
  const s = raw.trim();
  const frac = s.match(/^([\d.]+)\s*\/\s*([\d.]+)$/);
  const v = frac ? Number(frac[1]) / Number(frac[2]) : Number(s);
  return s === '' ? NaN : v;
}

function readLimits() {
  const maxCycleRaw = input('max-cycle').value.trim();
  return {
    maxStages: Number(select('stages').value),
    minTeeth: Number(input('min-teeth').value),
    maxTeeth: Number(input('max-teeth').value),
    maxCycle: maxCycleRaw === '' ? undefined : Number(maxCycleRaw),
  };
}

// ---------------------------------------------------------------- solve

function recompute() {
  const crankValue = parsePositive(input('crank-value').value);
  const targetValue = parsePositive(input('target-value').value);
  const crankDays = crankValue * UNITS[/** @type {keyof typeof UNITS} */ (select('crank-unit').value)];
  const targetDays = targetValue * UNITS[/** @type {keyof typeof UNITS} */ (select('target-unit').value)];
  const errBox = el('input-error');
  const badCrank = !(crankDays > 0 && Number.isFinite(crankDays));
  const badTarget = !(targetDays > 0 && Number.isFinite(targetDays));
  input('crank-value').setAttribute('aria-invalid', String(badCrank));
  input('target-value').setAttribute('aria-invalid', String(badTarget));
  if (badCrank || badTarget) {
    errBox.textContent = 'Periods must be positive numbers, for example 29.53 or 1/24.';
    return; // keep the last valid train on screen (Req 1.2)
  }
  errBox.textContent = '';
  state.crankDays = crankDays;
  state.targetDays = targetDays;
  state.R = crankDays / targetDays;
  el('ratio-value').textContent = state.R.toPrecision(9);

  let result;
  const limitIds = ['min-teeth', 'max-teeth', 'max-cycle'];
  try {
    result = solveTrains(state.R, readLimits());
    el('solve-message').textContent = result.message ?? '';
    el('limits-error').textContent = '';
    for (const id of limitIds) input(id).removeAttribute('aria-invalid');
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    el('solve-message').textContent = '';
    el('limits-error').textContent = msg;
    const bad = /Minimum/.test(msg) ? ['min-teeth'] : /Maximum/.test(msg) ? ['max-teeth'] : /cycle/.test(msg) ? ['max-cycle'] : [];
    for (const id of limitIds) input(id).setAttribute('aria-invalid', String(bad.includes(id)));
    // Keep the last valid train on screen (Req 1.2); only explain when there is nothing to show.
    if (!state.current || !machine) showEmpty(msg);
    return;
  }
  state.trains = result.trains;
  if (!result.trains.length) {
    setPlaying(false);
    state.trains = [];
    renderTrainList();
    setCurrent(null);
    showEmpty(result.message ?? 'No gear set fits these limits.');
    writeHash();
    return;
  }
  hideEmpty();

  const prev = state.current;
  let next = /** @type {Current | null} */ (null);
  if (state.showOriginal) next = originalCurrent();
  else if (prev) {
    const same = state.trains.find((t) => t.p === prev.p && t.q === prev.q);
    if (same) next = fromTrain(same);
  }
  if (!next && state.trains.length) next = fromTrain(state.trains[0]);
  renderTrainList();
  renderContinuedFraction();
  setCurrent(next);
  writeHash();
}

/** @param {Train} t @returns {Current} */
function fromTrain(t) {
  return { stages: t.stages, p: t.p, q: t.q, original: false, fromConvergent: t.fromConvergent, totalTeeth: t.totalTeeth, error: t.error };
}

/** @returns {Current} */
function originalCurrent() {
  const { p, q } = trainRatio(ANTIKYTHERA_LUNAR_TRAIN);
  return { stages: ANTIKYTHERA_LUNAR_TRAIN, p, q, original: true, fromConvergent: true, totalTeeth: ORIGINAL_TEETH, error: Math.abs(p / q - state.R) };
}

/** @param {Stage[]} stages */
const stagesText = (stages) => stages.map((s) => `${s.driver}/${s.driven}`).join(' × ');

/** @param {number} p @param {number} q */
const driftShort = (p, q) => {
  const d = driftReport(state.R, p / q);
  return d.exact ? 'exact' : `off 1 day / ${formatDuration(d.daysPerDayOfError)}`;
};

function renderTrainList() {
  const list = el('trains');
  list.replaceChildren();
  /** @type {Current[]} */
  const items = state.trains.map(fromTrain);
  if (state.showOriginal || state.antikythera) items.unshift(originalCurrent());
  items.forEach((c, i) => {
    const li = document.createElement('li');
    const label = document.createElement('label');
    label.className = 'candidate';
    label.style.animationDelay = `${Math.min(i, 8) * 45}ms`;
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'train';
    radio.value = String(i);
    radio.checked = !!state.current && state.current.p === c.p && state.current.q === c.q && state.current.original === c.original;
    radio.addEventListener('change', () => {
      state.showOriginal = c.original;
      setCurrent(c);
      writeHash();
    });
    const main = document.createElement('span');
    main.className = 't-main';
    main.textContent = stagesText(c.stages);
    if (c.original) main.append(tag('original'));
    else if (c.fromConvergent) main.append(tag('convergent'));
    const sub = document.createElement('span');
    sub.className = 't-sub';
    sub.textContent = `= ${c.p}/${c.q} · ${c.totalTeeth} teeth · ${driftShort(c.p, c.q)}`;
    label.append(radio, main, sub);
    li.appendChild(label);
    list.appendChild(li);
  });
}

/** @param {string} text */
function tag(text) {
  const s = document.createElement('span');
  s.className = 'tag';
  s.textContent = text;
  return s;
}

function renderContinuedFraction() {
  const terms = continuedFraction(state.R, 12);
  const shown = terms.slice(0, 10);
  el('cf-terms').textContent = `[${shown[0]}; ${shown.slice(1).join(', ')}${terms.length > 10 ? ', …' : ''}]`;
  const body = el('convergents');
  body.replaceChildren();
  for (const c of convergents(terms).slice(0, 9)) {
    const tr = document.createElement('tr');
    tr.dataset.key = `${c.p}/${c.q}`;
    const d = driftReport(state.R, c.p / c.q);
    for (const text of [`${c.p}/${c.q}`, (c.p / c.q).toFixed(6), d.exact ? 'exact' : formatDuration(d.daysPerDayOfError)]) {
      const td = document.createElement('td');
      td.textContent = text;
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
  highlightConvergent();
}

function highlightConvergent() {
  const key = state.current ? `${state.current.p}/${state.current.q}` : '';
  for (const tr of el('convergents').querySelectorAll('tr')) {
    tr.classList.toggle('hit', /** @type {HTMLElement} */ (tr).dataset.key === key);
  }
}

// ---------------------------------------------------------------- machine

/** @type {Map<number, string>} */
const pathCache = new Map();
/** @param {number} teeth */
function gearPathD(teeth) {
  let d = pathCache.get(teeth);
  if (!d) {
    d = pathData(gearOutline(teeth, 1, { samples: 4 }), 0, 0, 3);
    pathCache.set(teeth, d);
  }
  return d;
}

/** @param {string} msg */
function showEmpty(msg) {
  setPlaying(false);
  const lo = Number(input('min-teeth').value);
  const hint = lo > 40 ? ' Large minimum tooth counts make big speed changes impossible, because every gear is close to the same size.' : '';
  el('machine-empty-text').textContent = `${msg}${hint}`;
  el('machine-empty').hidden = false;
}
function hideEmpty() {
  el('machine-empty').hidden = true;
}
function resetLimits() {
  select('stages').value = '2';
  input('min-teeth').value = String(DEFAULT_LIMITS.minTeeth);
  input('max-teeth').value = String(DEFAULT_LIMITS.maxTeeth);
  input('max-cycle').value = '';
  state.showOriginal = false;
  recompute();
}

/** @param {Current | null} c */
function setCurrent(c) {
  state.current = c;
  const svg = el('machine');
  svg.classList.toggle('rebuild', false);
  svg.replaceChildren();
  machine = null;
  if (!c) {
    el('drift-text').textContent = '';
    el('export-size').textContent = '';
    return;
  }
  const layout = layoutTrain(c.stages, 1);
  const b = layoutBounds(layout);
  const pad = 6;
  svg.setAttribute('viewBox', `${b.minX - pad} ${b.minY - pad} ${b.width + 2 * pad} ${b.height + 2 * pad}`);
  // Size labels and handles relative to the drawing so they stay readable for any train.
  const u = Math.max(1, Math.max(b.width, b.height) / 100);

  // Dashed links show which shafts are connected.
  for (let i = 1; i < layout.shafts.length; i++) {
    const a = layout.shafts[i - 1], s = layout.shafts[i];
    svgEl('line', { x1: a.x, y1: a.y, x2: s.x, y2: s.y, class: 'shaft-link' }, svg);
  }

  /** @type {{ node: SVGGElement, shaft: number }[]} */
  const rotors = [];
  const ordered = [...layout.gears].sort((x, y) => x.layer - y.layer);
  for (const g of ordered) {
    const s = layout.shafts[g.shaft];
    const pos = /** @type {SVGGElement} */ (svgEl('g', { transform: `translate(${s.x} ${s.y})` }, svg));
    const rot = /** @type {SVGGElement} */ (svgEl('g', {}, pos));
    const { pitch } = gearRadii(g.teeth, 1);
    svgEl('path', { d: gearPathD(g.teeth), class: 'gear-path', fill: g.role === 'driver' ? 'url(#bronze)' : 'url(#bronze-dark)' }, rot);
    // Spokes make rotation readable.
    if (pitch > 9) {
      for (let k = 0; k < 4; k++) {
        const a = (k * TAU) / 4 + Math.PI / 4;
        svgEl('circle', { cx: Math.cos(a) * pitch * 0.55, cy: Math.sin(a) * pitch * 0.55, r: pitch * 0.2, class: 'bore' }, rot);
      }
    }
    svgEl('circle', { r: Math.max(1.2, Math.min(pitch * 0.18, 4)), class: 'hub' }, rot);
    svgEl('circle', { cx: pitch * 0.82, cy: 0, r: Math.min(0.7 * u, pitch * 0.08), fill: '#4fb3a1' }, rot); // marker on tooth 0
    svgEl('circle', { r: 0.6, class: 'bore' }, rot);
    rotors.push({ node: rot, shaft: g.shaft });
  }

  // Shaft labels (tooth counts), not rotating.
  layout.shafts.forEach((s, i) => {
    const teeth = layout.gears.filter((g) => g.shaft === i).map((g) => `${g.teeth}T`).join(' + ');
    const t = svgEl('text', { x: s.x, y: s.y + 6.5 * u, 'text-anchor': 'middle', class: 'label', style: `font-size:${3 * u}px;stroke-width:${0.8 * u}px` }, svg);
    t.textContent = i === 0 ? `crank · ${teeth}` : i === layout.shafts.length - 1 ? `${teeth} · dial` : teeth;
  });

  // Crank handle on shaft 0.
  const s0 = layout.shafts[0];
  const armLen = gearRadii(c.stages[0].driver, 1).pitch * 0.75;
  const crankPos = svgEl('g', { transform: `translate(${s0.x} ${s0.y})` }, svg);
  const crankArm = /** @type {SVGGElement} */ (svgEl('g', {}, crankPos));
  svgEl('line', { x1: 0, y1: 0, x2: armLen, y2: 0, class: 'crank-arm', style: `stroke-width:${1.6 * u}` }, crankArm);
  svgEl('circle', { cx: armLen, cy: 0, r: 2.2 * u, class: 'crank-knob' }, crankArm);

  // Every shaft returns to its start after prod(driven) crank turns; reduce the angle to keep float error tiny.
  const period = c.stages.reduce((n, s) => n * s.driven, 1);
  machine = { layout, rotors, crankArm, period };

  const d = driftReport(state.R, c.p / c.q);
  el('drift-text').textContent = d.text;
  const preset = PRESETS.find((x) => x.id === state.presetId);
  el('dial-label').textContent = preset ? preset.targetLabel : 'Dial: one target period';
  updateExportSize();
  const listHadFocus = el('trains').contains(document.activeElement);
  renderTrainList();
  if (listHadFocus) /** @type {HTMLInputElement | null} */ (el('trains').querySelector('input:checked'))?.focus();
  highlightConvergent();
  renderFrame();
  if (!reducedMotion) requestAnimationFrame(() => svg.classList.toggle('rebuild', true));
}

function renderFrame() {
  const c = state.current;
  if (!c || !machine) return;
  const crankTurns = state.crank / TAU;
  const geomAngle = machine.period < 1e7 ? state.crank % (TAU * machine.period) : state.crank;
  const angles = shaftAngles(c.stages, machine.layout.directions, geomAngle);
  for (const r of machine.rotors) r.node.setAttribute('transform', `rotate(${((angles[r.shaft] * 180) / Math.PI) % 360})`);
  machine.crankArm.setAttribute('transform', `rotate(${((geomAngle * 180) / Math.PI) % 360})`);

  const turns = crankTurns * (c.p / c.q);
  const ghost = crankTurns * state.R;
  drawDial(turns, ghost);

  const elapsedDays = crankTurns * state.crankDays;
  el('elapsed').textContent = `${elapsedDays < 0 ? '−' : ''}${formatDuration(Math.abs(elapsedDays))}`;
  el('turns').textContent = turns.toFixed(3);
  el('ghost-turns').textContent = ghost.toFixed(3);
  const errDays = accumulatedErrorDays(elapsedDays, state.R, c.p / c.q);
  const abs = Math.abs(errDays);
  el('drift-now').textContent = `${errDays >= 0 ? '+' : '−'}${abs >= 1 ? `${abs.toFixed(2)} days` : `${(abs * 24).toFixed(2)} hours`}`;
  const frac = abs <= 0 ? 0 : Math.min(1, Math.max(0, (Math.log10(abs) + 4) / 5));
  /** @type {HTMLElement} */ (el('drift-fill')).style.width = `${(frac * 100).toFixed(1)}%`;
  el('drift').classList.toggle('haunted', abs >= 1);
  el('machine').setAttribute('aria-valuenow', crankTurns.toFixed(2));
  el('machine').setAttribute('aria-valuetext', `${formatDuration(Math.abs(elapsedDays))} elapsed, ${turns.toFixed(2)} dial turns`);
}

/** @type {{ pointer: SVGElement, ghost: SVGElement } | null} */
let dial = null;
function buildDial() {
  const svg = el('dial');
  svg.replaceChildren();
  svgEl('circle', { r: 54, fill: '#0b1820', stroke: '#c08a3e', 'stroke-width': 2 }, svg);
  svgEl('circle', { r: 47, fill: 'none', stroke: '#16303a', 'stroke-width': 1 }, svg);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU - Math.PI / 2;
    const r0 = i % 6 === 0 ? 40 : 44;
    svgEl('line', { x1: Math.cos(a) * r0, y1: Math.sin(a) * r0, x2: Math.cos(a) * 50, y2: Math.sin(a) * 50, stroke: '#8fa3ad', 'stroke-width': i % 6 === 0 ? 1.6 : 0.6 }, svg);
  }
  const ghost = svgEl('g', { filter: 'url(#ghost-glow)' }, svg);
  svgEl('line', { x1: 0, y1: 8, x2: 0, y2: -46, stroke: '#cfe9ff', 'stroke-opacity': 0.7, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': '4 3' }, ghost);
  const pointer = svgEl('g', {}, svg);
  svgEl('line', { x1: 0, y1: 8, x2: 0, y2: -44, stroke: '#e7b866', 'stroke-width': 3.2, 'stroke-linecap': 'round' }, pointer);
  svgEl('circle', { r: 4.5, fill: '#c08a3e', stroke: '#2a1a07' }, svg);
  dial = { pointer, ghost };
}

/** @param {number} turns @param {number} ghost */
function drawDial(turns, ghost) {
  if (!dial) buildDial();
  if (!dial) return;
  const deg = (/** @type {number} */ t) => (((t % 1) + 1) % 1) * 360;
  dial.pointer.setAttribute('transform', `rotate(${deg(turns)})`);
  dial.ghost.setAttribute('transform', `rotate(${deg(ghost)})`);
}

// ---------------------------------------------------------------- crank interaction

function setupCrank() {
  const svg = /** @type {SVGSVGElement & HTMLElement} */ (/** @type {unknown} */ (el('machine')));
  let dragging = false;
  let last = 0;
  /** @param {PointerEvent} e */
  const angleAt = (e) => {
    if (!machine) return 0;
    const ctm = svg.getScreenCTM();
    if (!ctm) return 0;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const s = machine.layout.shafts[0];
    return Math.atan2(pt.y - s.y, pt.x - s.x);
  };
  svg.addEventListener('pointerdown', (e) => {
    if (!machine) return;
    dragging = true;
    last = angleAt(e);
    svg.setPointerCapture(e.pointerId);
    setPlaying(false);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const a = angleAt(e);
    let d = a - last;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    state.crank += d;
    last = a;
    renderFrame();
  });
  const end = () => { dragging = false; };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  svg.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? TAU : TAU / 36;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') state.crank += step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') state.crank -= step;
    else if (e.key === 'Home') state.crank = 0;
    else if (e.key === ' ') setPlaying(!state.playing);
    else return;
    e.preventDefault();
    renderFrame();
  });
}

/** @param {boolean} on */
function setPlaying(on) {
  state.playing = on;
  const b = el('btn-play');
  b.textContent = on ? 'Pause' : 'Play';
  b.setAttribute('aria-pressed', String(on));
  if (on) {
    state.lastFrame = performance.now();
    requestAnimationFrame(tick);
  }
}

/** @param {number} now */
function tick(now) {
  if (!state.playing) return;
  const dt = Math.min(0.1, (now - state.lastFrame) / 1000);
  state.lastFrame = now;
  state.crank += TAU * state.speed * dt;
  renderFrame();
  requestAnimationFrame(tick);
}

/** @param {number} s */
function setSpeed(s) {
  state.speed = s;
  select('speed').value = String(s);
}

// ---------------------------------------------------------------- export & share

function exportOptions() {
  return { moduleMm: Number(input('module').value) || 1.5, boreMm: Number(input('bore').value) || 4 };
}

function updateExportSize() {
  if (!state.current) return;
  try {
    const { width, height } = exportLayout(state.current.stages, exportOptions());
    const fits = width <= 600 && height <= 400;
    el('export-size').textContent = `Sheet ${Math.ceil(width)} × ${Math.ceil(height)} mm${fits ? ' (fits a 600 × 400 mm laser bed)' : ' (larger than a 600 × 400 mm bed: lower the module)'}.`;
  } catch (e) {
    el('export-size').textContent = e instanceof Error ? e.message : String(e);
  }
}

function doExport() {
  const c = state.current;
  if (!c) return;
  const svg = exportSvg(c.stages, { ...exportOptions(), title: `Gearwork ${stagesText(c.stages)} = ${c.p}/${c.q}` });
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `gearwork-${c.p}-${c.q}.svg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function writeHash() {
  const p = new URLSearchParams({
    c: input('crank-value').value,
    cu: select('crank-unit').value,
    t: input('target-value').value,
    tu: select('target-unit').value,
    s: select('stages').value,
    lo: input('min-teeth').value,
    hi: input('max-teeth').value,
  });
  const cy = input('max-cycle').value.trim();
  if (cy) p.set('cy', cy);
  if (state.presetId) p.set('preset', state.presetId);
  if (state.current) p.set('f', state.current.original ? 'original' : `${state.current.p}/${state.current.q}`);
  history.replaceState(null, '', `#${p.toString()}`);
}

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.has('t')) return false;
  input('crank-value').value = p.get('c') ?? '1';
  select('crank-unit').value = p.get('cu') ?? 'years';
  input('target-value').value = p.get('t') ?? '';
  select('target-unit').value = p.get('tu') ?? 'days';
  select('stages').value = p.get('s') ?? '2';
  input('min-teeth').value = p.get('lo') ?? String(DEFAULT_LIMITS.minTeeth);
  input('max-teeth').value = p.get('hi') ?? String(DEFAULT_LIMITS.maxTeeth);
  input('max-cycle').value = p.get('cy') ?? '';
  state.presetId = p.get('preset');
  const f = p.get('f');
  if (f === 'original') state.showOriginal = true;
  else if (f && /^\d+\/\d+$/.test(f)) {
    const [pp, qq] = f.split('/').map(Number);
    const r = reduce(pp, qq);
    state.current = { stages: [], p: r.p, q: r.q, original: false, fromConvergent: false, totalTeeth: 0, error: 0 };
  }
  return true;
}

async function share() {
  writeHash();
  const b = el('btn-share');
  try {
    await navigator.clipboard.writeText(location.href);
    b.textContent = 'Link copied';
  } catch {
    window.prompt('Copy this link:', location.href);
  }
  setTimeout(() => { b.textContent = 'Copy share link'; }, 1600);
}

// ---------------------------------------------------------------- Antikythera mode

/** @param {boolean} on */
function setAntikythera(on) {
  state.antikythera = on;
  if (!on) el('banner').hidden = true;
}

/**
 * @param {string} html trusted, static markup only
 * @param {{ label: string, action: () => void, primary?: boolean }[]} buttons
 */
function showBanner(html, buttons) {
  const box = el('banner');
  box.hidden = false;
  box.innerHTML = html;
  const row = document.createElement('div');
  row.className = 'row wrap';
  for (const b of buttons) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn${b.primary ? ' primary' : ''}`;
    btn.textContent = b.label;
    btn.addEventListener('click', b.action);
    row.appendChild(btn);
  }
  box.appendChild(row);
}

function antikytheraMode() {
  setAntikythera(true);
  applyPreset('sidereal');
  select('stages').value = '2';
  input('min-teeth').value = '12';
  input('max-teeth').value = '150';
  input('max-cycle').value = '19';
  state.current = null;
  recompute();
  const t = state.trains[0];
  if (t) setCurrent(fromTrain(t));
  writeHash();
  const d = t ? driftReport(state.R, t.p / t.q) : null;
  showBanner(
    `<p><strong>Rediscovered: ${t ? `${t.p}/${t.q}` : '—'}.</strong> Told only "the Moon goes around the sky ${state.R.toFixed(5)} times a year, and the gears must repeat every 19 years", the solver lands on the same ratio the Antikythera builders used. ${d ? d.text : ''}</p>`,
    [
      { label: 'Load the original 3-stage train', action: loadOriginal, primary: true },
      { label: 'Remove the 19-year limit', action: removeLimit },
    ],
  );
}

function loadOriginal() {
  if (!state.antikythera) antikytheraMode();
  state.showOriginal = true;
  setCurrent(originalCurrent());
  writeHash();
  showBanner(
    `<p><strong>The original lunar train: 64/38 × 48/24 × 127/32 = 254/19.</strong> Three stages and ${ORIGINAL_TEETH} teeth, cut by hand in bronze over 2,000 years ago (Freeth et al. reconstruction). Turn the crank: the dial is the Moon's position, the ghost is the real Moon.</p>`,
    [
      { label: 'Remove the 19-year limit', action: removeLimit, primary: true },
      { label: 'Back to the solver', action: antikytheraMode },
    ],
  );
}

function removeLimit() {
  if (!state.antikythera) antikytheraMode();
  input('max-cycle').value = '';
  state.showOriginal = false;
  recompute();
  const ancientErr = Math.abs(254 / 19 - state.R);
  const better = state.trains.filter((t) => t.error < ancientErr && t.totalTeeth < ORIGINAL_TEETH).sort((a, b) => a.totalTeeth - b.totalTeeth)[0];
  if (better) setCurrent(fromTrain(better));
  writeHash();
  const ancient = driftReport(state.R, 254 / 19);
  const mine = better ? driftReport(state.R, better.p / better.q) : null;
  showBanner(
    better && mine
      ? `<p><strong>Without the limit: ${stagesText(better.stages)} = ${better.p}/${better.q}.</strong> ${better.totalTeeth} teeth, off by 1 day every ${formatDuration(mine.daysPerDayOfError)}, versus the original's ${ORIGINAL_TEETH} teeth and ${formatDuration(ancient.daysPerDayOfError)}. The ancient builders still had a good reason for 254/19: their calendar dials ran on the same 19-year cycle, so the Moon gearing had to repeat every 19 turns of the crank.</p>`
      : '<p>No train beats the original within these limits.</p>',
    [
      { label: 'Load the original train', action: loadOriginal },
      { label: 'Back to the 19-year limit', action: antikytheraMode, primary: true },
    ],
  );
}

function judgeDemo() {
  antikytheraMode();
  state.crank = 0;
  setSpeed(0.25);
  if (!reducedMotion) setPlaying(true);
  el('banner').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
}

function jumpToWorkshop() {
  el('workshop').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
}

// ---------------------------------------------------------------- boot

function debounce(/** @type {() => void} */ fn, ms = 160) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let t;
  return () => {
    clearTimeout(t);
    t = setTimeout(fn, ms);
  };
}

function boot() {
  fillUnitSelects();
  input('min-teeth').value = String(DEFAULT_LIMITS.minTeeth);
  input('max-teeth').value = String(DEFAULT_LIMITS.maxTeeth);
  if (!readHash()) applyPreset('moon');
  renderPresets();
  buildDial();
  animateHeroEvidence();

  const onInput = debounce(() => {
    state.showOriginal = false;
    recompute();
  });
  for (const id of ['crank-value', 'target-value']) {
    input(id).addEventListener('input', () => {
      state.presetId = null;
      setAntikythera(false);
      renderPresets();
      onInput();
    });
  }
  for (const id of ['crank-unit', 'target-unit', 'stages', 'min-teeth', 'max-teeth', 'max-cycle']) {
    el(id).addEventListener('input', onInput);
    el(id).addEventListener('change', onInput);
  }
  for (const id of ['module', 'bore']) el(id).addEventListener('input', updateExportSize);

  el('btn-play').addEventListener('click', () => setPlaying(!state.playing));
  select('speed').addEventListener('change', () => setSpeed(Number(select('speed').value)));
  el('btn-reset').addEventListener('click', () => { state.crank = 0; renderFrame(); });
  el('btn-reset-limits').addEventListener('click', resetLimits);
  el('btn-export').addEventListener('click', doExport);
  el('btn-share').addEventListener('click', share);
  el('btn-antikythera').addEventListener('click', antikytheraMode);
  el('btn-hero-antikythera').addEventListener('click', judgeDemo);
  el('btn-jump-workshop').addEventListener('click', jumpToWorkshop);
  setupCrank();

  const lesson = createLesson({
    antikytheraMode,
    loadOriginal,
    removeLimit,
    applyPreset: (/** @type {string} */ id) => { setAntikythera(false); applyPreset(id); recompute(); },
    play: (/** @type {number} */ speed) => { setSpeed(speed); if (!reducedMotion) setPlaying(true); },
    pause: () => setPlaying(false),
    reset: () => { state.crank = 0; renderFrame(); },
  });
  el('btn-lesson').addEventListener('click', () => lesson.open(0));

  recompute();
}

boot();
