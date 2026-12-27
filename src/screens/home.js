// Acceso, pagos rápidos, posición global, menú y buscador.
import { store } from '../core/store.js';
import { esc, monthKey, monthName, norm } from '../core/format.js';
import { balance, wealth, month, cardSpent, sorted, byId } from '../domain/bank.js';
import { SHORTCUTS, PRODUCTS } from '../data/catalog.js';
import { icon, logo } from '../ui/icons.js';
import * as c from '../ui/components.js';

export const MENU = [
  ['Día a día', [['Cuentas', 'briefcase', '/account/main'], ['Tarjetas', 'card', '/cards'], ['Envío rápido', 'bolt', '/quick'], ['Transferir', 'send', '/transfer'], ['Programadas', 'calendar', '/scheduled']]],
  ['Tu dinero', [['Salud financiera', 'chart', '/finance'], ['Coach y metas', 'target', '/coach'], ['Contratar', 'plus', '/products']]],
  ['Ayuda y ajustes', [['Nia, asistente', 'chat', '/nia'], ['Tu gestora', 'headset', '/manager'], ['Buzón', 'mail', '/inbox'], ['Perfil', 'person', '/profile'], ['Configuración', 'gear', '/settings']]],
];

export const login = () => `<div class="login">
  <div class="brand">${logo()}<b>marea</b></div>
  <div class="login-copy"><p>Hola, ${esc(store.data.user.name)}</p><h1>Tu dinero, <em>con calma</em></h1></div>
  <div class="login-actions">${c.button('Entrar en la demo', c.act('unlock', 'quick'), 'light')}${c.button('Ir a mi posición global', c.act('unlock', 'home'), 'ghost-light')}
  <p>Aplicación de demostración independiente, sin relación con ningún banco. No pide claves ni mueve dinero.</p></div></div>`;

export function quick() {
  const { cards, contacts } = store.data;
  return `<div class="quick-head"><h1>Pagos rápidos</h1><button class="text-btn"${c.link('/home')}>Ver todo ${icon('right', 18)}</button></div>
  <div class="page"><div class="carousel cards">${cards.map(c.flipCard).join('')}</div>
  <p class="hint">Toca una tarjeta para ver sus datos ficticios.</p>
  ${c.section('Envío rápido', `<div class="people">${contacts.map((p) => `<button${c.link(`/quick/${p.id}`)}>${c.avatar(p.name)}<span>${esc(p.name.split(' ')[0])}</span></button>`).join('')}</div>`)}
  ${c.section('Tus tarjetas', c.panel(cards.map((x) => c.row({ ic: 'card', title: esc(x.name), sub: x.on ? `${c.money(cardSpent(store.data, x.id))} este mes` : 'Apagada', attrs: c.link(`/card/${x.id}`) })).join('')))}</div>`;
}

const accountTile = (a) => c.productTile({ name: esc(a.name), sub: `•${a.iban.slice(-4)}`, value: c.money(balance(store.data, a.id), { big: true }), note: 'Saldo disponible', to: `/account/${a.id}` });
const cardTile = (x) => c.productTile({ name: esc(x.name), sub: `•${x.last4}`, value: c.money(cardSpent(store.data, x.id), { big: true }), note: x.on ? 'Gastado este mes' : 'Tarjeta apagada', to: `/card/${x.id}`, theme: 'card-tile' });

function featured() {
  const d = store.data;
  const m = month(d, monthKey());
  const g = d.goals[0];
  const max = Math.max(m.income, m.expense, 1);
  return `${c.section('Principales productos', `<div class="carousel">${accountTile(d.accounts[0])}${cardTile(d.cards[0])}${d.accounts.slice(1).map(accountTile).join('')}${d.cards.slice(1).map(cardTile).join('')}</div>`) }
  ${d.today.length ? c.section('Tus atajos de hoy', c.panel(d.today.map((t) => c.row({ ic: 'send', title: esc(t.concept), sub: esc(byId(d.contacts, t.contactId).name), attrs: c.act('payToday', t.id), right: c.money(t.amount) + icon('right', 20) })).join(''))) : ''}
  ${c.section('Lo que más haces', `<div class="shortcuts">${d.shortcuts.slice(0, 4).map((id) => `<button${c.link(SHORTCUTS[id].to)}><i>${icon(SHORTCUTS[id].icon)}</i><span>${SHORTCUTS[id].name}</span></button>`).join('')}</div>`, `<button class="text-btn"${c.act('sheet', 'shortcuts')}>Editar</button>`)}
  ${c.section('De un vistazo', `<div class="bento">
    <button class="module wide"${c.link('/finance')}><b>Ingresos y gastos de ${monthName(monthKey())}</b><span class="compare"><span>Ingresos ${c.money(m.income)}</span><i style="width:${(m.income / max) * 100}%"></i><span>Gastos ${c.money(m.expense)}</span><i class="out" style="width:${(m.expense / max) * 100}%"></i></span></button>
    <button class="module serene"${c.link('/coach')}><b>Coach financiero</b>${g ? `<span>${esc(g.name)}</span>${c.progress(g.saved, g.target, g.name)}` : '<span>Crea tu primera meta</span>'}</button>
    <button class="module navy"${c.act('sheet', 'wealth')}><b>Tu patrimonio</b><strong>${c.money(wealth(d))}</strong></button></div>`)}`;
}
function products() {
  const d = store.data;
  return `${c.section('Cuentas', c.panel(d.accounts.map((a) => c.row({ title: esc(a.name), sub: `•${a.iban.slice(-4)}`, attrs: c.link(`/account/${a.id}`), right: `<b>${c.money(balance(d, a.id))}</b>` })).join('')))}
  ${c.section('Tarjetas', c.panel(d.cards.map((x) => c.row({ title: esc(x.name), sub: `${x.type} •${x.last4}`, attrs: c.link(`/card/${x.id}`), right: `<b>${c.money(cardSpent(d, x.id))}</b>` })).join('')), c.more('Ver tarjetas', '/cards'))}
  ${c.section('Metas', c.panel(d.goals.map((g) => c.row({ title: esc(g.name), sub: `de ${c.money(g.target)}`, attrs: c.link('/coach'), right: `<b>${c.money(g.saved)}</b>` })).join('') || c.empty('Aún no tienes metas', 'Créalas desde Coach financiero.')))}`;
}
export function home() {
  const { data: d, ui } = store;
  const unread = d.notices.filter((n) => !n.read).length;
  const label = { visible: 'Modo visible', smart: 'Modo inteligente', hidden: 'Modo oculto' }[d.settings.privacy];
  return `<header class="home-head"><div class="home-bar">${c.iconBtn(c.hidden() ? 'eyeoff' : 'eye', `Modo discreto: ${label}`, c.act('sheet', 'privacy'))}<span>${c.iconBtn('search', 'Buscar', c.link('/search'))}${c.iconBtn('mail', `Buzón, ${unread} sin leer`, c.link('/inbox'), unread ? '<i class="dot"></i>' : '')}${c.iconBtn('menu', 'Menú', c.act('sheet', 'menu'))}</span></div>
  <h1>Hola, ${esc(d.user.name)}</h1><button class="ask"${c.link('/nia')}>${icon('chat', 20)}<span>¿En qué te ayudo?</span></button></header>
  ${c.tabs([['destacado', 'Destacado'], ['productos', 'Tus productos']], ui.tab, 'tab')}
  <div class="page">${ui.tab === 'destacado' ? featured() : products()}</div>`;
}

export function results(q) {
  const n = norm(q.trim());
  if (!n) return `<div class="page">${MENU.map(([t, items]) => c.section(t, c.panel(items.map(([title, ic, to]) => c.row({ ic, title, attrs: c.link(to) })).join('')))).join('')}</div>`;
  const pages = MENU.flatMap(([, i]) => i).filter(([t]) => norm(t).includes(n));
  const prods = PRODUCTS.filter((p) => norm(p.name + p.text).includes(n));
  const moves = sorted(store.data.movements).filter((m) => norm(m.title).includes(n)).slice(0, 12);
  if (!pages.length && !prods.length && !moves.length) return c.empty('Sin resultados', 'Prueba con otra palabra.');
  return `<div class="page">${pages.length || prods.length ? c.section('Ir a', c.panel(pages.map(([title, ic, to]) => c.row({ ic, title, attrs: c.link(to) })).join('') + prods.map((p) => c.row({ ic: p.icon, title: p.name, sub: p.group, attrs: c.link(`/product/${p.id}`) })).join(''))) : ''}${moves.length ? c.section('Movimientos', c.panel(moves.map(c.movementRow).join(''))) : ''}</div>`;
}
export const searchBox = (label) => `<label class="search">${icon('search', 20)}<span class="sr">${label}</span><input data-model="query" value="${esc(store.ui.query)}" placeholder="${label}" autocomplete="off"></label>`;
export const search = () => `${c.topbar('Buscar')}${searchBox('Buscar en la app')}<div id="results">${results(store.ui.query)}</div>`;
