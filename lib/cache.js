// Caché en memoria para que las pestañas abran al instante sin esperar a Supabase
const store = new Map();

export function getCache(key, fallback = null) {
  return store.has(key) ? store.get(key) : fallback;
}

export function setCache(key, value) {
  store.set(key, value);
}

export function clearCache() {
  store.clear();
}