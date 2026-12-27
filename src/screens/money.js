// Cuentas, tarjetas, transferencias, envío rápido y operaciones programadas.
import { store } from '../core/store.js';
import { esc, euros, iso, norm, dayLabel, parseAmount } from '../core/format.js';
import { balance, byId, cardMovements, cardSpent, sorted, isDuplicate, checkAmount } from '../domain/bank.js';
import { icon } from '../ui/icons.js';
import { searchBox } from './home.js';
import * as c from '../ui/components.js';

// Devuelve el formulario activo de una pantalla, creándolo si procede.
export function flow(type, defaults) {
  if (store.ui.flow?.type !== type) store.ui.flow = { type, step: 1, error: '', ...defaults };
  return store.ui.flow;
}
const missing = () => c.topbar('No encontrado') + c.empty('Esta página no existe', 'Vuelve a la pantalla anterior.');

export function accountResults(id) {
  const { data: d, ui } = store;
  const q = norm(ui.query.trim());
  return c.movementList(sorted(d.movements).filter((m) => m.accountId === id
    && (!q || norm(m.title).includes(q)) && (ui.filter === 'todos' || (ui.filter === 'ingresos') === (m.amount > 0))));
}
export function account({ id }) {
  const a = byId(store.data.accounts, id);
  if (!a) return missing();
  return `<div class="hero">${c.topbar(esc(a.name), c.iconBtn('share', 'Descargar movimientos', c.act('csv', id)))}
    <p>Saldo disponible</p><strong>${c.money(balance(store.data, id), { big: true })}</strong><button class="iban"${c.act('copy', a.iban)}>${a.iban} · Copiar</button></div>
  <div class="actions"><button${c.act('transferFrom', id)}><i>${icon('send')}</i>Transferir</button><button${c.link('/transfer/own')}><i>${icon('swap')}</i>Traspasar</button><button${c.link('/scheduled')}><i>${icon('calendar')}</i>Programadas</button><button${c.act('sheet', `account:${id}`)}><i>${icon('doc')}</i>Datos</button></div>
  <div class="page"><h2>Movimientos</h2>${searchBox('Buscar movimientos')}${c.chips([['todos', 'Todos'], ['ingresos', 'Ingresos'], ['gastos', 'Gastos']], store.ui.filter, 'filter')}<div id="results" class="panel">${accountResults(id)}</div></div>`;
}

export const cards = () => `${c.topbar('Tarjetas', c.iconBtn('plus', 'Crear tarjeta virtual', c.link('/product/virtual')))}<div class="page">${store.data.cards.map((x) => `<article class="card-block"><button${c.link(`/card/${x.id}`)} aria-label="Abrir ${esc(x.name)}">${c.cardFace(x)}</button>${c.toggle(x.on ? 'Encendida' : 'Apagada', `Gastado: ${c.money(cardSpent(store.data, x.id))}`, x.on, c.act('cardToggle', `${x.id}:on`))}</article>`).join('')}</div>`;

export function card({ id }) {
  const x = byId(store.data.cards, id);
  if (!x) return missing();
  const spent = cardSpent(store.data, id);
  return `${c.topbar(esc(x.name))}<div class="page"><div class="single-card">${c.flipCard(x)}</div><p class="hint">Toca la tarjeta para girarla. El CVV de prueba cambia cada vez.</p>
  <div class="actions flat"><button${c.act('cardToggle', `${id}:on`)}><i>${icon('lock')}</i>${x.on ? 'Apagar' : 'Encender'}</button><button${c.link(`/card/${id}/settings`)}><i>${icon('gear')}</i>Ajustes</button><button${c.act('sheet', `purchase:${id}`)}><i>${icon('cart')}</i>Probar compra</button><button${c.act('sheet', `limit:${id}`)}><i>${icon('chart')}</i>Límite</button></div>
  ${c.section('Gastado este mes', c.panel(`<div class="limit"><strong>${c.money(spent)}</strong><span>de ${c.money(x.limit)}</span></div>${c.progress(spent, x.limit, 'Límite consumido')}`, 'pad'))}
  ${c.section('Movimientos', c.panel(c.movementList(cardMovements(store.data, id))))}</div>`;
}
export function cardSettings({ id }) {
  const x = byId(store.data.cards, id);
  if (!x) return missing();
  const t = (label, sub, key) => c.toggle(label, sub, x[key], c.act('cardToggle', `${id}:${key}`));
  return `${c.topbar('Ajustes de tarjeta')}<div class="page">${c.panel(t('Tarjeta encendida', 'Permite cualquier operación', 'on') + t('Compras online', 'Webs y aplicaciones', 'online') + t('Pagos en el extranjero', 'Fuera de España', 'abroad') + t('Pago sin contacto', 'En comercios físicos', 'contactless'))}
  ${c.panel(c.row({ ic: 'chart', title: 'Límite mensual', sub: c.money(x.limit), attrs: c.act('sheet', `limit:${id}`) }) + (x.type === 'Virtual' ? c.row({ ic: 'trash', title: 'Eliminar tarjeta virtual', attrs: c.act('sheet', `deleteCard:${id}`) }) : ''))}</div>`;
}

const steps = (n) => `<div class="steps" aria-label="Paso ${n} de 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
const summary = (rows) => `<dl class="summary">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const WHEN = { now: 'Ahora', date: 'En una fecha', monthly: 'Cada mes' };
const done = (title, rows, extra = '') => `<div class="done"><i>${icon('check', 40)}</i><h1>${title}</h1><p>Simulación sin validez. No se ha movido dinero real.</p>${c.panel(summary(rows), 'pad')}${c.button('Compartir justificante de demo', c.act('receipt'), 'secondary')}${extra}${c.button('Volver al inicio', c.link('/home'))}</div>`;

export function transfer({ own } = {}) {
  const d = store.data;
  const f = flow('transfer', { own: !!own, from: 'main', toAccount: own ? 'savings' : '', name: own ? byId(d.accounts, 'savings').name : '', iban: '', amount: '', concept: '', when: 'now', date: iso(new Date()) });
  const amount = parseAmount(f.amount);
  if (f.step === 'done') return done(f.when === 'now' ? 'Transferencia simulada' : 'Operación programada', [['Importe', euros(amount)], ['Para', esc(f.name)], ['Concepto', esc(f.concept) || 'Sin concepto'], ['Cuándo', f.when === 'now' ? 'Ahora' : dayLabel(f.date)]]);
  const from = byId(d.accounts, f.from);
  let body;
  if (f.step === 1 && f.own) {
    const pick = (key, label) => `<h2>${label}</h2>${c.panel(d.accounts.map((a) => `<button class="row pick" aria-pressed="${f[key] === a.id}"${c.act(key === 'from' ? 'ownFrom' : 'ownTo', a.id)}><span class="row-main"><b>${esc(a.name)}</b><span>${c.money(balance(d, a.id))}</span></span><i class="radio"></i></button>`).join(''))}`;
    body = pick('from', 'Desde') + pick('toAccount', 'Hasta') + c.error(f.error) + c.button('Continuar', c.act('trNext'));
  } else if (f.step === 1) {
    body = `<h2>¿A quién se lo envías?</h2>${c.panel(c.row({ ic: 'swap', title: 'A una de mis cuentas', attrs: c.link('/transfer/own') }) + c.row({ ic: 'plus', title: 'Nuevo destinatario ficticio', attrs: c.act('sheet', 'contact') }))}<h2>Contactos</h2>${c.panel(d.contacts.map((p) => `<button class="row"${c.act('trContact', p.id)}>${c.avatar(p.name)}<span class="row-main"><b>${esc(p.name)}</b><span>${p.iban}</span></span>${icon('right', 20)}</button>`).join(''))}`;
  } else if (f.step === 2) {
    body = `<p class="to">Para <b>${esc(f.name)}</b></p><label class="amount"><span class="sr">Importe en euros</span><input data-model="amount" value="${esc(f.amount)}" inputmode="decimal" placeholder="0,00" maxlength="12" autocomplete="off"><b>€</b></label><p class="center">${esc(from.name)}: ${c.money(balance(d, f.from))}</p>
    ${!f.own && d.accounts.length > 1 ? c.chips(d.accounts.map((a) => [a.id, esc(a.name)]), f.from, 'trFrom') : ''}${c.field({ label: 'Concepto (opcional)', model: 'concept', value: f.concept, max: 40 })}
    <h2>¿Cuándo?</h2>${c.chips(Object.entries(WHEN), f.when, 'trWhen')}${f.when !== 'now' ? c.field({ label: f.when === 'monthly' ? 'Primer envío' : 'Fecha', model: 'date', type: 'date', value: f.date, min: iso(new Date()) }) : ''}${c.error(f.error)}${c.button('Continuar', c.act('trNext'))}`;
  } else {
    body = `<h2>Revisa la operación</h2>${c.panel(`<strong class="big">${euros(amount)}</strong>${summary([['Desde', esc(from.name)], ['Para', esc(f.name)], ['Concepto', esc(f.concept) || 'Sin concepto'], ['Cuándo', f.when === 'now' ? 'Ahora' : `${WHEN[f.when]}, ${dayLabel(f.date)}`], ['Comisión', '0,00 €']])}`, 'pad')}
    ${isDuplicate(d, f.name, amount) ? '<p class="warn">Ya has simulado hoy un envío igual a esta persona.</p>' : ''}<p class="hint">Es una simulación: no saldrá dinero de ninguna cuenta.</p>${c.error(f.error)}${c.button('Confirmar simulación', c.act('trConfirm'))}`;
  }
  return `${c.topbar(f.own ? 'Traspaso' : 'Transferir')}<div class="page form">${steps(f.step)}${body}</div>`;
}

export function quickSend({ id }) {
  const d = store.data;
  const p = byId(d.contacts, id);
  if (!p) return missing();
  const f = flow('quick', { contactId: id, name: p.name, mode: 'send', amount: '', concept: '' });
  const amount = parseAmount(f.amount);
  if (f.step === 'done') return done(f.mode === 'send' ? 'Envío simulado' : 'Solicitud simulada', [['Importe', euros(amount)], [f.mode === 'send' ? 'Para' : 'A', esc(p.name)], ['Concepto', esc(f.concept) || 'Sin concepto']]);
  return `${c.topbar('Envío rápido')}<div class="page form"><div class="person">${c.avatar(p.name)}<b>${esc(p.name)}</b><span>${p.phone}</span></div>
  ${f.step === 1 ? `${c.chips([['send', 'Enviar'], ['request', 'Solicitar']], f.mode, 'quickMode')}<label class="amount"><span class="sr">Importe en euros</span><input data-model="amount" value="${esc(f.amount)}" inputmode="decimal" placeholder="0,00" maxlength="9" autocomplete="off"><b>€</b></label>${c.field({ label: 'Concepto (opcional)', model: 'concept', value: f.concept, max: 35 })}<p class="hint">Entre 0,50 € y 1.000 € por operación.</p>${c.error(f.error)}${c.button('Continuar', c.act('quickNext'))}`
    : `${c.panel(`<strong class="big">${euros(amount)}</strong>${summary([['Operación', f.mode === 'send' ? 'Enviar' : 'Solicitar'], ['Concepto', esc(f.concept) || 'Sin concepto']])}`, 'pad')}${f.mode === 'send' && isDuplicate(d, p.name, amount) ? '<p class="warn">Ya has simulado hoy un envío igual a esta persona.</p>' : ''}${c.error(f.error)}${c.button('Confirmar simulación', c.act('quickConfirm'))}`}</div>`;
}

export const scheduled = () => `${c.topbar('Programadas', c.iconBtn('plus', 'Nueva transferencia', c.link('/transfer')))}<div class="page">${store.data.scheduled.length ? c.panel(store.data.scheduled.map((s) => c.row({ ic: 'calendar', title: esc(s.name), sub: `${dayLabel(s.date)}${s.when === 'monthly' ? ' · Cada mes' : ''}${checkAmount(store.data, s.from, s.amount) ? ' · Saldo insuficiente' : ''}`, right: c.money(s.amount) + icon('right', 20), attrs: c.act('sheet', `scheduled:${s.id}`) })).join('')) : c.empty('No hay operaciones programadas', 'Elige una fecha futura al hacer una transferencia.') + c.button('Programar una', c.link('/transfer'))}</div>`;
