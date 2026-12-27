const PREFIX = 'pg-hostel';

function createKey(key) {
  return `${PREFIX}:${key}`;
}

export const localStorageService = {
  get(key, fallback = null) {
    if (typeof window === 'undefined') {
      return fallback;
    }

    const storedValue = window.localStorage.getItem(createKey(key));

    if (storedValue === null) {
      return fallback;
    }

    try {
      return JSON.parse(storedValue);
    } catch {
      return storedValue;
    }
  },
  set(key, value) {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(createKey(key), JSON.stringify(value));
  },
  remove(key) {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.removeItem(createKey(key));
  },
};
