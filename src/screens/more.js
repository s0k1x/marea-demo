// Salud financiera, coach, contratación, buzón, ayuda, perfil y configuración.
import { store } from '../core/store.js';
import { esc, monthKey, monthName, dayLabel } from '../core/format.js';
import { month, sorted, byId, loanQuote } from '../domain/bank.js';
import { CATEGORIES, PRODUCTS } from '../data/catalog.js';
import { icon } from '../ui/icons.js';
import * as c from '../ui/components.js';

export function finance() {
  const { data: d, ui } = store;
  const key = monthKey(ui.monthOffset);
  const m = month(d, key);
  let at = 0;
  const stops = m.cats.map(([id, v]) => { const from = at; at += (v / m.expense) * 360; return `${CATEGORIES[id].color} ${from}deg ${at}deg`; });
  const hist = [-5, -4, -3, -2, -1, 0].map((o) => [o, month(d, monthKey(o))]);
  const max = Math.max(1, ...hist.flatMap(([, x]) => [x.income, x.expense]));
  return `<header class="plain-head"><h1>Salud financiera</h1></header><div class="page">
  <div class="month">${c.iconBtn('back', 'Mes anterior', `${c.act('month', '-1')}${ui.monthOffset <= -5 ? ' disabled' : ''}`)}<b>${monthName(key)} ${key.slice(0, 4)}</b>${c.iconBtn('right', 'Mes siguiente', `${c.act('month', '1')}${ui.monthOffset >= 0 ? ' disabled' : ''}`)}</div>
  ${c.panel(`<div class="donut" style="background:conic-gradient(${stops.join(',') || '#E2E6EA 0deg 360deg'})"><span>Gastos<b>${c.money(m.expense)}</b></span></div><div class="pair"><span>Ingresos<b>${c.money(m.income)}</b></span><span>Diferencia<b>${c.money(m.income - m.expense, { sign: true })}</b></span></div>`, 'pad')}
  ${c.section('En qué gastas', c.panel(m.cats.map(([id, v]) => `<button class="row"${c.link(`/category/${id}`)}><span class="row-ic" style="--tone:${CATEGORIES[id].color}">${icon(CATEGORIES[id].icon)}</span><span class="row-main"><b>${CATEGORIES[id].name}</b>${d.budgets[id] ? `<span>Presupuesto ${c.money(d.budgets[id])}</span>${c.progress(v, d.budgets[id], CATEGORIES[id].name)}` : `<span>${Math.round((v / m.expense) * 100)} % del gasto</span>`}</span><span class="row-right">${c.money(v)}</span></button>`).join('') || c.empty('Sin gastos', 'No hay datos en este mes.')))}
  ${c.section('Últimos seis meses', c.panel(`<div class="bars">${hist.map(([o, x]) => `<button aria-label="${monthName(monthKey(o))}" aria-pressed="${o === ui.monthOffset}"${c.act('monthSet', o)}><span><i style="height:${(x.income / max) * 100}%"></i><i class="out" style="height:${(x.expense / max) * 100}%"></i></span>${monthName(monthKey(o)).slice(0, 3)}</button>`).join('')}</div><p class="legend"><i></i>Ingresos<i class="out"></i>Gastos</p>`, 'pad'))}</div>`;
}
export function category({ id }) {
  const cat = CATEGORIES[id];
  if (!cat) return c.topbar('Categoría') + c.empty('No existe', 'Vuelve atrás.');
  const key = monthKey(store.ui.monthOffset);
  const list = sorted(store.data.movements).filter((m) => m.category === id && m.date.startsWith(key));
  const total = -list.filter((m) => m.amount < 0).reduce((t, m) => t + m.amount, 0);
  const b = store.data.budgets[id];
  return `${c.topbar(cat.name)}<div class="page">${c.panel(`<p>${monthName(key)}</p><strong class="big">${c.money(total)}</strong>${b ? c.progress(total, b, 'Presupuesto') + `<p>Presupuesto: ${c.money(b)}</p>` : ''}${c.button(b ? 'Cambiar presupuesto' : 'Crear presupuesto', c.act('sheet', `budget:${id}`), 'secondary')}`, 'pad')}${c.panel(c.movementList(list))}</div>`;
}
export function coach() {
  const d = store.data;
  const prev = month(d, monthKey(-1));
  const left = prev.income - prev.expense;
  return `${c.topbar('Coach financiero')}<div class="page"><div class="coach"><h2>Primero, <em>vemos</em> cómo estás</h2><p>El mes pasado ingresaste ${c.money(prev.income)} y gastaste ${c.money(prev.expense)}.</p><p>${left > 0 ? `Te quedaron ${c.money(left)}. Puedes apartar una parte.` : 'Gastaste más de lo que ingresaste. Revisa tus categorías.'}</p><button class="text-btn"${c.link('/finance')}>Ver mis gastos ${icon('right', 18)}</button></div>
  ${c.section('Tus metas', d.goals.map((g) => c.panel(`<div class="goal"><h3>${esc(g.name)}</h3><button class="text-btn"${c.act('sheet', `goal:${g.id}`)}>Aportar</button></div>${c.progress(g.saved, g.target, g.name)}<p>${c.money(g.saved)} de ${c.money(g.target)}</p>`, 'pad')).join('') || c.empty('Aún no tienes metas', 'Empieza con una cantidad pequeña.'))}${c.button('Crear una meta', c.act('sheet', 'newGoal'))}</div>`;
}

export const products = () => `<header class="plain-head"><h1>Contratar</h1><p>Productos ficticios de demostración</p></header><div class="page">${[...new Set(PRODUCTS.map((p) => p.group))].map((g) => c.section(g, c.panel(PRODUCTS.filter((p) => p.group === g).map((p) => c.row({ ic: p.icon, title: p.name, sub: p.text, attrs: c.link(`/product/${p.id}`) })).join('')))).join('')}</div>`;
export function loanResult() {
  const { amount, months } = store.ui.loan;
  const q = loanQuote(amount, months);
  return `<p>Cuota orientativa</p><strong class="big">${c.money(q.fee)}</strong><p>${c.money(amount * 100)} en ${months} meses. Interés ficticio del ${q.rate} % anual. Total: ${c.money(q.total)}.</p>`;
}
export function product({ id }) {
  const p = byId(PRODUCTS, id);
  if (!p) return c.topbar('Producto') + c.empty('No existe', 'Vuelve atrás.');
  const l = store.ui.loan;
  const range = (label, key, min, max, step) => `<label class="range"><span>${label}</span><input type="range" data-model="loan.${key}" min="${min}" max="${max}" step="${step}" value="${l[key]}"></label>`;
  return `${c.topbar(p.group)}<div class="page"><div class="product-hero">${icon(p.icon, 40)}<h2>${p.name}</h2><p>${p.text}</p></div>${id === 'loan' ? c.panel(range('Importe', 'amount', 1000, 60000, 500) + range('Plazo', 'months', 12, 96, 6) + `<div id="loan" aria-live="polite">${loanResult()}</div>`, 'pad') : ''}${c.panel(p.points.map((x) => c.row({ ic: 'check', title: x, right: '' })).join(''))}${id === 'loan' ? '' : c.button(p.cta, c.act('contract', id))}</div>`;
}

export function inbox({ tab } = {}) {
  const { data: d, ui } = store;
  const now = tab || ui.inbox;
  const body = now === 'docs'
    ? c.panel([0, -1, -2, -3, -4, -5].map((o) => { const k = monthKey(o); return c.row({ ic: 'doc', title: `Extracto de ${monthName(k)}`, sub: 'CSV ficticio', attrs: c.act('statement', k), right: icon('down', 20) }); }).join(''))
    : d.notices.length ? c.panel(d.notices.map((n) => `<button class="row ${n.read ? '' : 'unread'}"${c.act('notice', n.id)}><span class="row-main"><b>${esc(n.title)}</b><span>${esc(n.text)}</span><small>${dayLabel(n.date)}</small></span>${icon('right', 20)}</button>`).join('')) + c.button('Marcar todo como leído', c.act('readAll'), 'secondary') : c.empty('Todo al día', 'No tienes avisos.');
  return `<header class="plain-head"><h1>Buzón</h1></header>${c.tabs([['avisos', 'Avisos'], ['docs', 'Documentos']], now, 'inbox')}<div class="page">${body}</div>`;
}
const talk = (list, action, label) => `<div class="chat" aria-live="polite">${list.map((m) => `<div class="bubble ${m.me ? 'me' : ''}">${esc(m.text)}${m.to ? `<button class="text-btn"${c.link(m.to)}>${m.label}</button>` : ''}</div>`).join('')}</div><form class="composer" data-form="${action}"><label class="sr" for="msg">${label}</label><input id="msg" name="text" placeholder="${label}" maxlength="240" autocomplete="off"><button class="icon-btn" aria-label="Enviar">${icon('up')}</button></form>`;
export const manager = () => `<header class="plain-head"><h1>Tu gestora</h1></header><div class="page chat-page"><div class="person">${c.avatar('Clara Montes')}<b>Clara Montes</b><span>Gestora ficticia</span></div>${c.button('Pedir cita', c.act('sheet', 'appointment'), 'secondary')}${store.data.appointments.map((a) => c.panel(c.row({ ic: 'calendar', title: `Cita: ${dayLabel(a.date)}`, sub: a.time, right: `<button class="text-btn"${c.act('cancelAppointment', a.id)}>Cancelar</button>` }))).join('')}${talk(store.data.messages, 'message', 'Escribe un mensaje')}</div>`;
export const nia = () => `${c.topbar('Nia')}<div class="page chat-page"><div class="chips">${['¿Cuánto saldo tengo?', '¿Cuánto he gastado?', 'Apagar una tarjeta', 'Hacer una transferencia'].map((q) => `<button class="chip"${c.act('ask', q)}>${q}</button>`).join('')}</div>${talk(store.ui.chat, 'ask', 'Pregúntame algo')}</div>`;

export function profile() {
  const u = store.data.user;
  return `${c.topbar('Perfil')}<div class="page"><div class="person">${c.avatar(`${u.name} ${u.surname}`)}<b>${esc(u.name)} ${esc(u.surname)}</b><span>${esc(u.email)}</span></div>${c.panel(c.row({ ic: 'person', title: 'Datos personales', attrs: c.act('sheet', 'profile') }) + c.row({ ic: 'doc', title: 'Documentos', attrs: c.link('/inbox/docs') }) + c.row({ ic: 'gear', title: 'Configuración', attrs: c.link('/settings') }) + c.row({ ic: 'exit', title: 'Salir', attrs: c.act('lock') }))}</div>`;
}
export function settings() {
  const s = store.data.settings;
  const t = (label, sub, key) => c.toggle(label, sub, s[key], c.act('setting', key));
  return `${c.topbar('Configuración')}<div class="page">${c.section('Privacidad', c.panel(c.row({ ic: 'eye', title: 'Modo discreto', sub: { visible: 'Visible', smart: 'Inteligente', hidden: 'Oculto' }[s.privacy], attrs: c.act('sheet', 'privacy') })))}
  ${c.section('Avisos dentro de la app', c.panel(t('Pagos con tarjeta', 'Al simular una compra', 'payments') + t('Transferencias', 'Al simular un envío', 'receipts') + t('Productos', 'Al mostrar interés por uno', 'offers')))}
  ${c.section('Demo', c.panel(c.row({ ic: 'flip', title: 'Restablecer datos ficticios', attrs: c.act('sheet', 'reset') }) + c.row({ ic: 'lock', title: 'Sobre esta aplicación', attrs: c.act('sheet', 'about') })))}</div>`;
}
