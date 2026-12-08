/* Penyimpanan aman: localStorage bila ada, memori bila diblokir. */
const PREFIX = 'dilema-';
const memory = new Map();

function storageOk() {
  try {
    const k = PREFIX + '__tes';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch (e) {
    return false;
  }
}
const OK = storageOk();

export const store = {
  get(key, fallback) {
    if (fallback === undefined) fallback = null;
    try {
      const raw = OK ? localStorage.getItem(PREFIX + key) : memory.get(key);
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    const raw = JSON.stringify(value);
    try {
      if (OK) localStorage.setItem(PREFIX + key, raw);
      else memory.set(key, raw);
    } catch (e) {
      memory.set(key, raw);
    }
  },
  remove(key) {
    try {
      if (OK) localStorage.removeItem(PREFIX + key);
      memory.delete(key);
    } catch (e) { /* abaikan */ }
  }
};

export function rotateSessionId() {
  let id;
  try {
    id = crypto.randomUUID();
  } catch (e) {
    id = [0, 1, 2, 3].map(function () {
      return Math.random().toString(16).slice(2, 10).padEnd(8, '0');
    }).join('-');
  }
  store.set('session', id);
  return id;
}

export function getSessionId() {
  const id = store.get('session', null);
  if (typeof id === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(id)) return id;
  return rotateSessionId();
}
