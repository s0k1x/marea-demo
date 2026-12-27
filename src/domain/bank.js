// Reglas de negocio simuladas. No conocen la interfaz ni realizan peticiones de red.
import { iso, uid, monthKey, fromIso, addMonths } from '../core/format.js';

const sum = (list) => list.reduce((t, m) => t + m.amount, 0);
const today = () => iso(new Date());
export const QUICK = { min: 50, max: 100000, day: 200000 };

export const byId = (list, id) => list.find((x) => x.id === id);
export const balance = (d, id) => byId(d.accounts, id).opening + sum(d.movements.filter((m) => m.accountId === id));
export const cardMovements = (d, id) => sorted(d.movements.filter((m) => m.cardId === id));
export const cardSpent = (d, id, key = monthKey()) => -sum(d.movements.filter((m) => m.cardId === id && m.amount < 0 && m.date.startsWith(key)));
export const sorted = (list) => list.map((m, i) => [m, i]).sort((a, b) => b[0].date.localeCompare(a[0].date) || b[1] - a[1]).map(([m]) => m);
export const wealth = (d) => d.accounts.reduce((t, a) => t + balance(d, a.id), 0) + d.goals.reduce((t, g) => t + g.saved, 0);

const counts = (m) => m.category !== 'traspaso' && m.category !== 'ahorro';
export function month(d, key) {
  const list = d.movements.filter((m) => m.date.startsWith(key) && counts(m));
  const cats = {};
  list.filter((m) => m.amount < 0).forEach((m) => { cats[m.category] = (cats[m.category] || 0) - m.amount; });
  return {
    income: sum(list.filter((m) => m.amount > 0)),
    expense: -sum(list.filter((m) => m.amount < 0)),
    cats: Object.entries(cats).sort((a, b) => b[1] - a[1]),
  };
}

export function addMovement(d, m) {
  const item = { id: uid('m'), date: today(), accountId: null, cardId: null, note: '', ...m };
  d.movements.push(item);
  return item;
}
export function notify(d, title, text, to) {
  d.notices.unshift({ id: uid('n'), date: today(), title, text, read: false, to });
}

export function checkAmount(d, accountId, amount) {
  if (!Number.isFinite(amount) || amount <= 0) return 'Escribe un importe válido, por ejemplo 25,50.';
  if (amount > balance(d, accountId)) return 'El importe supera el saldo ficticio de la cuenta.';
  return '';
}
export function checkQuick(d, amount, request) {
  if (!Number.isFinite(amount) || amount < QUICK.min) return 'El mínimo es 0,50 €.';
  if (amount > QUICK.max) return 'El máximo por operación es 1.000 €.';
  if (request) return '';
  const used = -sum(d.movements.filter((m) => m.kind === 'Envío rápido' && m.date === today()));
  if (used + amount > QUICK.day) return 'Superas el máximo diario de 2.000 €.';
  return checkAmount(d, 'main', amount);
}
export const isDuplicate = (d, name, amount) => d.movements.some((m) => m.date === today() && m.party === name && m.amount === -amount);

function execute(d, t) {
  if (checkAmount(d, t.from, t.amount)) return null;
  const own = t.toAccount ? byId(d.accounts, t.toAccount) : null;
  const m = addMovement(d, {
    accountId: t.from, amount: -t.amount, party: t.name, title: t.concept || t.name,
    category: own ? 'traspaso' : 'envios', kind: own ? 'Traspaso' : 'Transferencia',
  });
  if (own) addMovement(d, { accountId: own.id, amount: t.amount, title: t.concept || 'Traspaso recibido', category: 'traspaso', kind: 'Traspaso' });
  return m;
}
export function transfer(d, t) {
  if (t.when === 'now') return execute(d, t);
  const s = { ...t, id: uid('s'), start: t.date, runs: 0 };
  d.scheduled.push(s);
  return s;
}
export function runScheduled(d) {
  const now = today();
  for (const s of [...d.scheduled]) {
    while (s.date <= now) {
      const ok = execute(d, s);
      notify(d, ok ? 'Transferencia programada simulada' : 'Transferencia no realizada', ok ? `Se ha simulado el pago a ${s.name}.` : `No había saldo para el pago a ${s.name}.`, '/scheduled');
      if (s.when !== 'monthly') { d.scheduled = d.scheduled.filter((x) => x !== s); break; }
      s.runs += 1;
      s.date = iso(addMonths(fromIso(s.start), s.runs));
    }
  }
}

export function purchase(d, card, { place, amount }) {
  let reason = '';
  if (!card.on) reason = 'la tarjeta está apagada';
  else if (place === 'online' && !card.online) reason = 'las compras online están desactivadas';
  else if (place === 'abroad' && !card.abroad) reason = 'los pagos en el extranjero están desactivados';
  else if (place === 'store' && !card.contactless) reason = 'el pago sin contacto está desactivado';
  else if (cardSpent(d, card.id) + amount > card.limit) reason = 'supera el límite mensual';
  else if (card.accountId && checkAmount(d, card.accountId, amount)) reason = 'no hay saldo suficiente';
  if (reason) { notify(d, 'Compra rechazada', `No se ha simulado la compra: ${reason}.`, `/card/${card.id}`); return reason; }
  const title = { online: 'Tienda online de prueba', store: 'Comercio de prueba', abroad: 'Comercio extranjero de prueba' }[place];
  addMovement(d, { title, amount: -amount, category: 'compras', cardId: card.id, accountId: card.accountId, kind: 'Compra con tarjeta' });
  if (d.settings.payments) notify(d, 'Pago con tarjeta', `Compra ficticia en ${title}.`, `/card/${card.id}`);
  return '';
}

export function saveToGoal(d, goal, amount) {
  const error = checkAmount(d, 'main', amount);
  if (error) return error;
  goal.saved += amount;
  addMovement(d, { accountId: 'main', amount: -amount, title: `Meta: ${goal.name}`, category: 'ahorro', kind: 'Ahorro' });
  return '';
}

export function loanQuote(amount, months, rate = 7) {
  const r = rate / 1200;
  const fee = Math.round((amount * 100 * r) / (1 - (1 + r) ** -months));
  return { fee, total: fee * months, rate };
}
