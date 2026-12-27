// Estado de la aplicación: `data` se guarda en localStorage, `ui` vive solo en memoria.
import { createSeed } from '../data/seed.js';

const KEY = 'marea-demo-v1';

export const newUi = () => ({
  unlocked: false, tab: 'destacado', sheet: null, flow: null, query: '',
  filter: 'todos', monthOffset: 0, inbox: 'avisos', away: false, loading: false,
  chat: [{ me: false, text: 'Hola, soy Nia. Puedo consultar tus datos de demostración o llevarte a una operación.' }],
  loan: { amount: 12000, months: 48 },
});

export const store = { data: null, ui: newUi() };
const listeners = new Set();

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emit() { listeners.forEach((fn) => fn()); }

export function load() {
  try { store.data = JSON.parse(localStorage.getItem(KEY)); } catch { store.data = null; }
  if (!store.data || store.data.version !== 1) { store.data = createSeed(new Date()); save(); }
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store.data)); } catch { /* modo privado: la sesión sigue en memoria */ }
}
export function commit() { save(); emit(); }
export function resetData() {
  store.data = createSeed(new Date());
  store.ui = { ...newUi(), unlocked: true };
  save();
}
