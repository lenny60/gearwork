// UI smoke test: runs the real src/ui/app.js against a minimal fake DOM.
// It catches runtime errors (missing ids, bad wiring) in the full user flows.
// It does not check visuals; those are checked by hand in a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

class FakeNode {
  /** @param {string} tag */
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    /** @type {FakeNode[]} */ this.children = [];
    /** @type {Record<string, string>} */ this.attrs = {};
    /** @type {Record<string, string>} */ this.style = {};
    /** @type {Record<string, string>} */ this.dataset = {};
    /** @type {Record<string, Function[]>} */ this.listeners = {};
    /** @type {Set<string>} */ this.classes = new Set();
    const self = this;
    this.classList = {
      toggle: (/** @type {string} */ c, /** @type {boolean} */ on) => (on ? self.classes.add(c) : self.classes.delete(c)),
      add: (/** @type {string} */ c) => self.classes.add(c),
      contains: (/** @type {string} */ c) => self.classes.has(c),
    };
    this.textContent = '';
    this.innerHTML = '';
    this.hidden = false;
    this.value = '';
    this.checked = false;
    this.disabled = false;
    /** @type {FakeNode | null} */ this.parentNode = null;
  }
  set className(v) { this.attrs.class = v; }
  get className() { return this.attrs.class ?? ''; }
  /** @param {string} k @param {string} v */
  setAttribute(k, v) { this.attrs[k] = String(v); }
  /** @param {string} k */
  getAttribute(k) { return this.attrs[k] ?? null; }
  /** @param {string} k */
  removeAttribute(k) { delete this.attrs[k]; }
  /** @param {FakeNode} c */
  appendChild(c) { this.children.push(c); c.parentNode = this; if (this.tagName === 'SELECT' && !this.value) this.value = c.value; return c; }
  /** @param {...(FakeNode | string)} cs */
  append(...cs) { for (const c of cs) if (typeof c !== 'string') this.appendChild(c); }
  replaceChildren() { this.children = []; }
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter((c) => c !== this); }
  /** @param {string} t @param {Function} f */
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  /** @param {string} t @param {Record<string, unknown>} [e] */
  fire(t, e = {}) { for (const f of this.listeners[t] ?? []) f({ preventDefault() {}, key: '', shiftKey: false, ...e }); }
  click() { this.fire('click'); }
  focus() {}
  /** @param {FakeNode} n @returns {boolean} */
  contains(n) { return this === n || this.children.some((c) => c.contains(n)); }
  /** @returns {FakeNode[]} */
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  /** @param {string} sel */
  querySelectorAll(sel) {
    const tag = sel.split(':')[0].toUpperCase();
    return this.all().filter((n) => n.tagName === tag && (!sel.includes(':checked') || n.checked));
  }
  /** @param {string} sel */
  querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
  setPointerCapture() {}
  getScreenCTM() { return null; }
}

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
/** @type {Map<string, FakeNode>} */
const byId = new Map();
for (const m of html.matchAll(/<(\w+)[^>]*\sid="([^"]+)"/g)) {
  const n = new FakeNode(m[1]);
  if (m[1] === 'select') {
    // keep <option> values so .value works
    const block = html.slice(m.index, html.indexOf('</select>', m.index));
    for (const o of block.matchAll(/<option value="([^"]+)"( selected)?/g)) {
      const opt = new FakeNode('option');
      opt.value = o[1];
      n.appendChild(opt);
      if (o[2]) n.value = o[1];
    }
  }
  const v = m[0].match(/value="([^"]*)"/);
  if (v && m[1] === 'input') n.value = v[1];
  byId.set(m[2], n);
}

const body = new FakeNode('body');
const g = /** @type {any} */ (globalThis);
g.document = {
  getElementById: (/** @type {string} */ id) => byId.get(id) ?? null,
  createElement: (/** @type {string} */ t) => new FakeNode(t),
  createElementNS: (/** @type {string} */ _ns, /** @type {string} */ t) => new FakeNode(t),
  body,
  activeElement: null,
  addEventListener() {},
};
g.window = { matchMedia: () => ({ matches: false }), prompt() {} };
g.history = { replaceState: (/** @type {unknown} */ _a, /** @type {unknown} */ _b, /** @type {string} */ h) => { g.location.hash = h; } };
g.location = { hash: '', href: 'http://localhost/' };
g.requestAnimationFrame = () => 0;
let exported = '';
const RealBlob = globalThis.Blob;
g.Blob = class extends RealBlob {
  /** @param {any[]} parts @param {any} opts */
  constructor(parts, opts) { super(parts, opts); exported = String(parts[0]); }
};
URL.createObjectURL = () => 'blob:x';
URL.revokeObjectURL = () => {};
g.DOMPoint = class { constructor() { this.x = 0; this.y = 0; } matrixTransform() { return this; } };

const $ = (/** @type {string} */ id) => {
  const n = byId.get(id);
  if (!n) throw new Error(`no #${id}`);
  return n;
};
const bannerButton = (/** @type {RegExp} */ label) => {
  const b = $('banner').all().find((n) => n.tagName === 'BUTTON' && label.test(n.textContent));
  if (!b) throw new Error(`no banner button ${label}`);
  return b;
};

test('boots, solves the default preset and draws a train', async () => {
  await import('../src/ui/app.js');
  await new Promise((r) => setTimeout(r, 0));
  assert.ok($('trains').children.length > 0, 'train list rendered');
  assert.ok($('machine').children.length > 0, 'machine drawn');
  assert.match($('drift-text').textContent, /Off by 1 day every/);
  assert.match($('ratio-value').textContent, /^12\.36/);
  assert.match(g.location.hash, /preset=moon/);
});

test('Antikythera mode rediscovers 254/19, loads the original, removes the limit', () => {
  $('btn-antikythera').click();
  assert.match($('banner').innerHTML, /Rediscovered: 254\/19/);
  bannerButton(/original 3-stage/).click();
  assert.match($('banner').innerHTML, /64\/38 × 48\/24 × 127\/32/);
  assert.match(g.location.hash, /f=original/);
  bannerButton(/Remove the 19-year limit/).click();
  assert.match($('banner').innerHTML, /Without the limit/);
});

test('crank keys turn the machine and the drift readout updates', () => {
  $('btn-antikythera').click();
  bannerButton(/original 3-stage/).click();
  for (let i = 0; i < 36 * 5; i++) $('machine').fire('keydown', { key: 'ArrowRight', shiftKey: true });
  assert.match($('elapsed').textContent, /years/);
  assert.notEqual($('drift-now').textContent, '+0.00 hours');
});

test('invalid input shows an error and keeps the train', () => {
  const before = $('machine').children.length;
  $('target-value').value = 'abc';
  $('target-value').fire('input');
  return new Promise((r) => setTimeout(r, 250)).then(() => {
    assert.match($('input-error').textContent, /positive numbers/);
    assert.equal($('machine').children.length, before);
  });
});

test('every lesson step runs', () => {
  $('btn-lesson').click();
  for (let i = 0; i < 4; i++) $('lesson-next').click();
  assert.equal($('lesson-title').textContent, 'The ghost in the machine');
  $('lesson-close').click();
  assert.equal($('lesson').hidden, true);
});

test('export produces a laser-cut SVG', () => {
  $('btn-export').click();
  assert.match(exported, /<svg[^>]+width="[\d.]+mm"/);
  assert.match($('export-size').textContent, /Sheet \d+ × \d+ mm/);
});

test('impossible limits explain themselves in the machine area, and reset brings the gears back', async () => {
  const wait = () => new Promise((r) => setTimeout(r, 250));
  $('btn-reset-limits').click();
  assert.equal($('machine-empty').hidden, true);

  $('min-teeth').value = '100';
  $('min-teeth').fire('input');
  await wait();
  assert.equal($('machine-empty').hidden, false, 'overlay shown when no train fits');
  assert.match($('machine-empty-text').textContent, /No train fits 100–150 teeth/);
  assert.equal($('machine').children.length, 0);

  $('min-teeth').value = '2';
  $('min-teeth').fire('input');
  await wait();
  assert.match($('limits-error').textContent, /at least 6/);
  assert.equal($('min-teeth').getAttribute('aria-invalid'), 'true');
  assert.equal($('machine-empty').hidden, false, 'still explains instead of going blank');

  $('btn-reset-limits').click();
  assert.equal($('machine-empty').hidden, true);
  assert.equal($('limits-error').textContent, '');
  assert.ok($('machine').children.length > 0, 'gears drawn again');
});
