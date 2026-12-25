// Minimal browser globals for the app modules: an in-memory localStorage,
// a document whose getElementById always returns a stub element (created on
// first use and kept until resetEnv), and requestAnimationFrame.

const elements = new Map();
const store = new Map();
// id -> Map(type -> handlers). Kept across resetEnv so handlers that a module
// wired at import time can still be fired after a test resets the elements.
const elListeners = new Map();

function listenersFor(id, type) {
  if (!elListeners.has(id)) elListeners.set(id, new Map());
  const byType = elListeners.get(id);
  if (!byType.has(type)) byType.set(type, []);
  return byType.get(type);
}

function makeElement(id) {
  const classes = new Set();
  const attrs = new Set();
  const attrMap = new Map();
  return {
    id,
    value: '',
    textContent: '',
    innerHTML: '',
    style: {},
    dataset: {},
    classList: {
      add: (...c) => c.forEach(x => classes.add(x)),
      remove: (...c) => c.forEach(x => classes.delete(x)),
      toggle: (c, force) => {
        const on = force === undefined ? !classes.has(c) : !!force;
        if (on) classes.add(c); else classes.delete(c);
        return on;
      },
      contains: c => classes.has(c),
    },
    toggleAttribute(name, force) {
      const on = force === undefined ? !attrs.has(name) : !!force;
      if (on) attrs.add(name); else attrs.delete(name);
      return on;
    },
    hasAttribute: name => attrs.has(name),
    addEventListener(type, fn) { listenersFor(id, type).push(fn); },
    removeEventListener(type, fn) {
      const fns = listenersFor(id, type);
      const i = fns.indexOf(fn);
      if (i >= 0) fns.splice(i, 1);
    },
    appendChild() {},
    remove() {},
    click() {},
    setAttribute(n, v) { attrMap.set(n, String(v)); },
    getAttribute: n => (attrMap.has(n) ? attrMap.get(n) : null),
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
    contains: () => false,
    focus() {},
    dispatchEvent: () => true,
  };
}

/** The stub element for an id (the same object the app sees). */
export function el(id) {
  if (!elements.has(id)) elements.set(id, makeElement(id));
  return elements.get(id);
}

/** Handlers registered with el(id).addEventListener(type, fn). */
export function elHandlers(id, type) { return [...listenersFor(id, type)]; }

/**
 * Call every handler registered on el(id) for `type`, with a fake event
 * (target defaults to el(id); preventDefault/stopPropagation are no-ops).
 * Returns a promise that settles when every handler's result has settled.
 */
export function fire(id, type, event = {}) {
  const ev = {
    type, target: el(id), currentTarget: el(id),
    preventDefault() { ev.defaultPrevented = true; }, stopPropagation() {},
    defaultPrevented: false, ...event,
  };
  return Promise.all(elHandlers(id, type).map(fn => fn(ev)));
}

/** Forget every element handler (for files that re-run an init function). */
export function resetElListeners() { elListeners.clear(); }

/** Clear all stub elements and localStorage. */
export function resetEnv() {
  elements.clear();
  store.clear();
}

globalThis.localStorage = {
  get length() { return store.size; },
  key: i => [...store.keys()][i] ?? null,
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: k => { store.delete(k); },
  clear: () => store.clear(),
};

const docListeners = new Map();
/** Handlers registered with document.addEventListener(type, fn). */
export function docHandlers(type) { return docListeners.get(type) || []; }

globalThis.document = {
  getElementById: el,
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: tag => makeElement(tag),
  head: makeElement('head'),
  body: makeElement('body'),
  addEventListener(type, fn) {
    if (!docListeners.has(type)) docListeners.set(type, []);
    docListeners.get(type).push(fn);
  },
  removeEventListener() {},
  dispatchEvent: () => true,
};

globalThis.window = globalThis;
globalThis.requestAnimationFrame = cb => setTimeout(() => cb(Date.now()), 0);
