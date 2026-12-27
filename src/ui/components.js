// Componentes reutilizables: funciones puras que devuelven HTML.
import { esc, euros, dayLabel } from '../core/format.js';
import { store } from '../core/store.js';
import { CATEGORIES } from '../data/catalog.js';
import { icon } from './icons.js';

export const act = (name, arg = '') => ` data-act="${name}" data-arg="${esc(arg)}"`;
export const link = (path) => act('go', path);
export const hidden = () => {
  const mode = store.data.settings.privacy;
  return mode === 'hidden' || (mode === 'smart' && store.ui.away);
};
export function money(cents, { sign = false, big = false } = {}) {
  if (hidden()) return '<span class="money" aria-label="Importe oculto">••••• €</span>';
  const text = (sign && cents > 0 ? '+' : '') + euros(cents);
  if (!big) return `<span class="money">${text}</span>`;
  const [whole, dec] = text.split(',');
  return `<span class="money">${whole}<small>,${dec}</small></span>`;
}
export const iconBtn = (name, label, attrs, extra = '') => `<button class="icon-btn" aria-label="${label}"${attrs}>${icon(name)}${extra}</button>`;
export const button = (label, attrs, kind = '') => `<button class="btn ${kind}"${attrs}>${label}</button>`;
export const topbar = (title, right = '') => `<header class="topbar">${iconBtn('back', 'Volver', act('back'))}<h1>${title}</h1><span class="topbar-right">${right}</span></header>`;
export const section = (title, body, more = '') => `<section class="section"><div class="section-head"><h2>${title}</h2>${more}</div>${body}</section>`;
export const more = (label, path) => `<button class="text-btn"${link(path)}>${label}</button>`;
export const row = ({ ic, title, sub = '', right = icon('right', 20), attrs, tone = '' }) => {
  const tag = attrs ? 'button' : 'div';
  return `<${tag} class="row"${attrs || ''}>${ic ? `<span class="row-ic ${tone}">${icon(ic)}</span>` : ''}<span class="row-main"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span><span class="row-right">${right}</span></${tag}>`;
};
export const panel = (body, cls = '') => `<div class="panel ${cls}">${body}</div>`;
export const productTile = ({ name, sub, value, note, to, theme = '' }) => `<button class="product-tile ${theme}"${link(to)}><span>${name}<small>${sub}</small></span>${value ? `<strong>${value}</strong>` : ''}${note ? `<em>${note}</em>` : ''}</button>`;
export const toggle = (label, sub, on, attrs) => `<button class="row" role="switch" aria-checked="${on}"${attrs}><span class="row-main"><b>${label}</b>${sub ? `<span>${sub}</span>` : ''}</span><i class="switch"></i></button>`;
export const chips = (items, current, name) => `<div class="chips">${items.map(([id, label]) => `<button class="chip" aria-pressed="${id === current}"${act(name, id)}>${label}</button>`).join('')}</div>`;
export const tabs = (items, current, name) => `<div class="tabs" role="tablist">${items.map(([id, label]) => `<button role="tab" aria-selected="${id === current}"${act(name, id)}>${label}</button>`).join('')}</div>`;
export const progress = (value, max, label) => {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return `<div class="progress ${value > max ? 'over' : ''}" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`;
};
export const field = ({ label, model, value = '', type = 'text', mode = '', hint = '', max = 60, min = '' }) => `<label class="field"><span>${label}</span><input type="${type}" data-model="${model}" value="${esc(value)}" ${mode ? `inputmode="${mode}"` : ''} ${min ? `min="${min}"` : ''} maxlength="${max}" autocomplete="off">${hint ? `<small>${hint}</small>` : ''}</label>`;
export const error = (text) => (text ? `<p class="error" role="alert">${esc(text)}</p>` : '');
export const empty = (title, text) => `<div class="empty">${icon('search', 32)}<b>${title}</b><p>${text}</p></div>`;
export const avatar = (name) => `<span class="avatar">${esc(name.split(' ').slice(0, 2).map((x) => x[0]).join(''))}</span>`;
export const skeleton = () => `<div class="page">${'<div class="skeleton"></div>'.repeat(5)}<span class="sr">Cargando</span></div>`;

export const movementRow = (m) => {
  const c = CATEGORIES[m.category];
  return row({ ic: c.icon, title: esc(m.title), sub: c.name, attrs: act('movement', m.id), right: `<span class="${m.amount > 0 ? 'plus' : ''}">${money(m.amount, { sign: true })}</span>` });
};
export function movementList(list) {
  if (!list.length) return empty('No hay movimientos', 'Prueba con otra búsqueda o cambia el filtro.');
  let day = '';
  return list.map((m) => {
    const head = m.date !== day ? `<h3 class="day">${dayLabel(m.date)}</h3>` : '';
    day = m.date;
    return head + movementRow(m);
  }).join('');
}
export const cardFace = (c, back = false) => `<div class="bank-card ${c.theme} ${c.on ? '' : 'off'}">${back
  ? `<span class="card-top"><b>Datos ficticios</b><i>DEMO</i></span><span class="pan">0000 0000 0000 ${c.last4}</span><span class="card-data"><span>Caduca<b>${c.exp}</b></span><span>CVV<b data-cvv>000</b></span></span>`
  : `<span class="card-top"><b>marea</b><i>DEMO</i></span><span class="card-name">${esc(c.name)}</span><span class="card-data"><span>${c.type}<b>•••• ${c.last4}</b></span>${c.on ? '' : '<span class="off-label">Apagada</span>'}</span>`}</div>`;
export const flipCard = (c) => `<button class="flip" aria-label="Girar ${esc(c.name)}"${act('flip', c.id)}><span class="flip-in"><span class="face">${cardFace(c)}</span><span class="face rear">${cardFace(c, true)}</span></span></button>`;
