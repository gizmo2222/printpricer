// Browser storage that is full or nearly full, on top of the fake localStorage
// in env.js. A write that does not fit throws like a real browser's and leaves
// the old value. Each function returns the one that lifts the limit again.
import './env.js';

const noRoom = () => new DOMException('The quota has been exceeded.', 'QuotaExceededError');

function wrapSetItem(fits) {
  const { setItem } = localStorage;
  localStorage.setItem = (key, value) => {
    if (!fits(key, String(value))) throw noRoom();
    setItem(key, value);
  };
  return () => { localStorage.setItem = setItem; };
}

/** Characters stored, keys and values together. */
export function storedChars() {
  let n = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    n += key.length + localStorage.getItem(key).length;
  }
  return n;
}

/** Room for `limit` characters in all. A write that makes a value shorter always goes through. */
export function limitStorage(limit) {
  return wrapSetItem((key, value) => {
    const old = localStorage.getItem(key);
    const grows = value.length - (old == null ? -key.length : old.length);
    return grows <= 0 || storedChars() + grows <= limit;
  });
}

/** No room for this key, whatever the value. */
export function fullFor(fullKey) {
  return wrapSetItem(key => key !== fullKey);
}
