// Punto de entrada: pinta la ruta actual y delega eventos.
import { store, load, subscribe, commit, emit } from '../core/store.js';
import { runScheduled } from '../domain/bank.js';
import { resolve } from './router.js';
import { actions, forms } from './actions.js';
import { login, results } from '../screens/home.js';
import { accountResults } from '../screens/money.js';
import { loanResult } from '../screens/more.js';
import { renderSheet } from '../ui/sheets.js';
import { skeleton } from '../ui/components.js';
import { icon, logo } from '../ui/icons.js';

const $ = (s) => document.querySelector(s);
const NAV = [['home', 'Inicio', 'home'], ['finance', 'Salud Financiera', 'heart'], ['products', 'Contratar', 'plus'], ['quick', 'Enviar dinero', 'wallet'], ['manager', 'Contactar', 'support']];
let last = null;
let openSheet = null;
let depth = 0;
let direction = 'push';
let returnFocus = null;
const path = () => location.hash.slice(1) || '/login';

function render() {
  const here = path();
  if (!store.ui.unlocked && here !== '/login') { location.replace('#/login'); return; }
  const route = here === '/login' ? null : resolve(here);
  if (here !== '/login' && !route) { location.replace('#/home'); return; }
  const view = $('#view');
  const changed = here !== last;
  const focused = !changed && document.activeElement;
  const memo = focused && view.contains(focused) ? { act: focused.dataset.act, arg: focused.dataset.arg, id: focused.id } : null;
  view.innerHTML = store.ui.loading ? skeleton() : route ? route.screen(route.params) : login();
  document.body.classList.toggle('is-login', !route);
  $('#nav').innerHTML = route ? `<div class="nav-brand">${logo()}<b>marea</b></div>${NAV.map(([id, label, ic]) => `<button data-act="go" data-arg="/${id}" ${route.nav === id ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></button>`).join('')}` : '';
  if (changed) {
    view.classList.remove('push', 'pop'); void view.offsetWidth; view.classList.add(direction);
    window.scrollTo(0, 0); view.focus({ preventScroll: true });
  } else if (memo) {
    const again = memo.id ? document.getElementById(memo.id) : [...view.querySelectorAll('[data-act]')].find((e) => e.dataset.act === memo.act && e.dataset.arg === memo.arg);
    again?.focus({ preventScroll: true });
  }
  if (view.querySelector('.chat .me')) window.scrollTo(0, document.body.scrollHeight);
  last = here; direction = 'push';
  renderOverlay();
}
function renderOverlay() {
  const box = $('#overlay');
  const ref = store.ui.sheet;
  if (ref && !openSheet) returnFocus = document.activeElement;
  const fresh = ref !== openSheet;
  box.innerHTML = ref ? renderSheet(ref) : '';
  box.classList.toggle('settled', !fresh);
  $('#shell').inert = !!ref;
  document.body.classList.toggle('locked', !!ref);
  if (ref) box.querySelector('.sheet .icon-btn').focus({ preventScroll: true });
  else if (openSheet && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  openSheet = ref;
}
function navigated() {
  const from = last?.split('/')[1];
  if (from === store.ui.flow?.type) store.ui.flow = null;
  store.ui.sheet = null; store.ui.query = ''; store.ui.filter = 'todos';
  render();
}
let toastTimer;
const app = {
  go(to) { store.ui.sheet = null; if (path() === to) return emit(); depth += 1; location.hash = to; },
  back() { direction = 'pop'; if (depth > 0) { depth -= 1; history.back(); } else location.hash = '/home'; },
  later: (fn, ms) => setTimeout(fn, ms),
  toast(text) { const t = $('#toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200); },
  done(text) { store.ui.sheet = null; commit(); app.toast(text); },
  async copy(text) { try { await navigator.clipboard.writeText(text); app.toast('Copiado'); } catch { app.toast(text); } },
  async share(text) { if (navigator.share) { try { await navigator.share({ text }); } catch { /* cancelado por la persona */ } } else app.copy(text); },
  csv(list, name) {
    const cell = (v) => { const s = String(v); return `"${(/^[=+@\t-]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
    const body = ['DEMO: DATOS FICTICIOS SIN VALIDEZ', 'Fecha;Movimiento;Importe', ...list.map((m) => `${m.date};${cell(m.title)};${(m.amount / 100).toFixed(2).replace('.', ',')}`)].join('\r\n');
    const url = URL.createObjectURL(new Blob([`\ufeff${body}`], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); app.toast('Archivo ficticio descargado');
  },
  flip(id) {
    const el = [...document.querySelectorAll('.flip')].find((e) => e.dataset.arg === id);
    el.classList.toggle('turned');
    el.querySelector('[data-cvv]').textContent = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled) actions[el.dataset.act](el.dataset.arg, app);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const error = forms[f.dataset.form](Object.fromEntries(new FormData(f)), app);
  const box = f.querySelector('.form-error');
  if (error && box) { box.innerHTML = ''; const p = document.createElement('p'); p.className = 'error'; p.setAttribute('role', 'alert'); p.textContent = error; box.appendChild(p); }
});
document.addEventListener('input', (e) => {
  const key = e.target.dataset.model;
  if (!key) return;
  if (key === 'query') {
    store.ui.query = e.target.value;
    const [, screen, id] = path().split('/');
    $('#results').innerHTML = screen === 'account' ? accountResults(id) : results(store.ui.query);
  } else if (key.startsWith('loan.')) { store.ui.loan[key.slice(5)] = Number(e.target.value); $('#loan').innerHTML = loanResult(); }
  else if (store.ui.flow) store.ui.flow[key] = e.target.value;
});
document.addEventListener('keydown', (e) => {
  if (!store.ui.sheet) return;
  if (e.key === 'Escape') actions.close();
  if (e.key === 'Tab') {
    const list = [...$('.sheet').querySelectorAll('button:not(:disabled),input:not([type=hidden]),select')];
    const edge = e.shiftKey ? list[0] : list.at(-1);
    if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? list.at(-1) : list[0]).focus(); }
  }
});
window.addEventListener('hashchange', navigated);
load(); runScheduled(store.data); commit(); subscribe(render); render();
