// Acciones de botones y formularios. Reciben `app` con navegación, avisos y descargas.
import { store, commit, emit, resetData, newUi } from '../core/store.js';
import { parseAmount, iso, uid, euros, monthKey, fromIso } from '../core/format.js';
import * as bank from '../domain/bank.js';

const ui = () => store.ui;
const data = () => store.data;
const setFlow = (patch) => { Object.assign(ui().flow, { error: '' }, patch); emit(); };
const freshTransfer = (patch) => ({ type: 'transfer', step: 1, error: '', own: false, from: 'main', toAccount: '', name: '', iban: '', amount: '', concept: '', when: 'now', date: iso(new Date()), ...patch });
const plain = (cents) => euros(cents).replace(' €', '').replace(/\./g, '');
const last4 = () => String(Math.floor(1000 + Math.random() * 9000));

export const actions = {
  go: (path, app) => app.go(path),
  back: (_, app) => {
    const f = ui().flow;
    if (f && f.step > 1) return setFlow({ step: f.step - 1 });
    return app.back();
  },
  unlock: (to, app) => { ui().unlocked = true; ui().loading = true; app.go(`/${to}`); app.later(() => { ui().loading = false; emit(); }, 450); },
  lock: (_, app) => { store.ui = newUi(); app.go('/login'); emit(); },
  sheet: (ref) => { ui().sheet = ref; emit(); },
  close: () => { ui().sheet = null; emit(); },
  movement: (id) => { ui().sheet = `movement:${id}`; emit(); },
  flip: (id, app) => app.flip(id),
  tab: (v) => { ui().tab = v; emit(); },
  filter: (v) => { ui().filter = v; emit(); },
  inbox: (v, app) => { ui().inbox = v; app.go(v === 'docs' ? '/inbox/docs' : '/inbox'); },
  month: (v) => { ui().monthOffset = Math.max(-5, Math.min(0, ui().monthOffset + Number(v))); emit(); },
  monthSet: (v) => { ui().monthOffset = Number(v); emit(); },
  privacy: (v) => { data().settings.privacy = v; ui().away = false; commit(); },
  away: () => { ui().away = !ui().away; emit(); },
  setting: (k) => { data().settings[k] = !data().settings[k]; commit(); },
  shortcutUp: (id) => { const s = data().shortcuts; const i = s.indexOf(id); if (i > 0) [s[i - 1], s[i]] = [s[i], s[i - 1]]; commit(); },
  copy: (text, app) => app.copy(text),
  cardToggle: (arg, app) => { const [id, key] = arg.split(':'); const x = bank.byId(data().cards, id); x[key] = !x[key]; commit(); app.toast(key === 'on' ? `Tarjeta ${x.on ? 'encendida' : 'apagada'}` : 'Ajuste guardado'); },
  deleteCard: (id, app) => { data().cards = data().cards.filter((x) => x.id !== id); commit(); app.go('/cards'); app.toast('Tarjeta eliminada'); },
  payToday: (id, app) => { const t = bank.byId(data().today, id); const p = bank.byId(data().contacts, t.contactId); ui().flow = freshTransfer({ step: 2, name: p.name, iban: p.iban, amount: plain(t.amount), concept: t.concept, todayId: id }); app.go('/transfer'); },
  transferFrom: (id, app) => { ui().flow = freshTransfer({ from: id }); app.go('/transfer'); },
  trContact: (id) => { const p = bank.byId(data().contacts, id); setFlow({ step: 2, name: p.name, iban: p.iban }); },
  trFrom: (id) => setFlow({ from: id }),
  ownFrom: (id) => setFlow({ from: id }),
  ownTo: (id) => setFlow({ toAccount: id, name: bank.byId(data().accounts, id).name }),
  trWhen: (when) => setFlow({ when }),
  trNext: () => {
    const f = ui().flow;
    if (f.step === 1) return setFlow(f.from === f.toAccount ? { error: 'Elige dos cuentas distintas.' } : { step: 2 });
    const amount = parseAmount(f.amount);
    if (!(amount > 0)) return setFlow({ error: 'Escribe un importe válido, por ejemplo 25,50.' });
    if (f.when !== 'now' && !(f.date >= iso(new Date()))) return setFlow({ error: 'Elige hoy o una fecha futura.' });
    const error = f.when === 'now' ? bank.checkAmount(data(), f.from, amount) : '';
    return setFlow(error ? { error } : { step: 3 });
  },
  trConfirm: () => {
    const f = ui().flow;
    if (f.step !== 3) return;
    const amount = parseAmount(f.amount);
    if (!bank.transfer(data(), { from: f.from, toAccount: f.toAccount, name: f.name, amount, concept: f.concept.trim(), when: f.when, date: f.date })) return setFlow({ error: 'No hay saldo ficticio suficiente.' });
    bank.runScheduled(data());
    if (f.todayId) data().today = data().today.filter((t) => t.id !== f.todayId);
    if (f.when === 'now' && data().settings.receipts) bank.notify(data(), 'Transferencia simulada', `${euros(amount)} para ${f.name}.`, '/account/main');
    f.step = 'done'; f.error = ''; commit();
  },
  quickMode: (mode) => setFlow({ mode }),
  quickNext: () => { const f = ui().flow; const error = bank.checkQuick(data(), parseAmount(f.amount), f.mode === 'request'); setFlow(error ? { error } : { step: 2 }); },
  quickConfirm: () => {
    const f = ui().flow;
    if (f.step !== 2) return;
    const amount = parseAmount(f.amount);
    const error = bank.checkQuick(data(), amount, f.mode === 'request');
    if (error) return setFlow({ error });
    if (f.mode === 'send') bank.addMovement(data(), { accountId: 'main', amount: -amount, title: f.concept.trim() || f.name, party: f.name, category: 'envios', kind: 'Envío rápido' });
    if (data().settings.receipts) bank.notify(data(), f.mode === 'send' ? 'Envío simulado' : 'Solicitud simulada', `${euros(amount)}, ${f.name}.`, '/account/main');
    f.step = 'done'; f.error = ''; commit();
  },
  receipt: (_, app) => { const f = ui().flow; app.share(`SIMULACIÓN SIN VALIDEZ. Demo Marea, ${euros(parseAmount(f.amount))}, ${f.name}. No se ha movido dinero.`); },
  cancelScheduled: (id, app) => { data().scheduled = data().scheduled.filter((s) => s.id !== id); ui().sheet = null; commit(); app.toast('Operación cancelada'); },
  removeBudget: (id) => { delete data().budgets[id]; ui().sheet = null; commit(); },
  deleteGoal: (id, app) => {
    const g = bank.byId(data().goals, id);
    if (g.saved) bank.addMovement(data(), { accountId: 'main', amount: g.saved, title: `Meta cerrada: ${g.name}`, category: 'ahorro', kind: 'Ahorro' });
    data().goals = data().goals.filter((x) => x !== g); ui().sheet = null; commit(); app.toast('Meta eliminada');
  },
  contract: (id, app) => {
    if (id === 'virtual') { ui().sheet = 'newCard'; return emit(); }
    if (id === 'savings') {
      const a = { id: uid('a'), name: 'Nuevo ahorro', opening: 0, iban: `ES00 0000 0000 0000 0000 ${last4()}` };
      data().accounts.push(a); commit(); app.go(`/account/${a.id}`); return app.toast('Cuenta ficticia abierta');
    }
    if (data().settings.offers) bank.notify(data(), 'Producto guardado', 'Has mostrado interés por un producto ficticio.', `/product/${id}`);
    data().messages.push({ me: false, text: 'He visto que te interesa un producto. Es ficticio, pero puedes pedir una cita de prueba.' });
    commit(); return app.go('/manager');
  },
  notice: (id, app) => { const n = bank.byId(data().notices, id); n.read = true; commit(); app.go(n.to); },
  readAll: () => { data().notices.forEach((n) => { n.read = true; }); commit(); },
  statement: (key, app) => app.csv(data().movements.filter((m) => m.accountId && m.date.startsWith(key)), `demo-extracto-${key}.csv`),
  csv: (id, app) => app.csv(data().movements.filter((m) => m.accountId === id), 'demo-movimientos.csv'),
  cancelAppointment: (id) => { data().appointments = data().appointments.filter((a) => a.id !== id); commit(); },
  ask: (q) => { ui().chat.push({ me: true, text: q }, answer(q)); emit(); },
  reset: (_, app) => { resetData(); app.go('/home'); emit(); app.toast('Datos restablecidos'); },
};

export function answer(q) {
  const d = data();
  const t = q.toLowerCase();
  if (/saldo|dinero|cu[aá]nto tengo/.test(t)) return { text: d.settings.privacy === 'visible' ? `En Cuenta Diaria tienes ${euros(bank.balance(d, 'main'))} ficticios.` : 'Tienes activo el modo discreto. Abre la cuenta para consultar el saldo.', to: '/account/main', label: 'Ver cuenta' };
  if (/gast|ingres|resumen/.test(t)) { const m = bank.month(d, monthKey()); return { text: d.settings.privacy === 'visible' ? `Este mes has gastado ${euros(m.expense)} e ingresado ${euros(m.income)}.` : 'Tienes activo el modo discreto. Aquí está tu resumen.', to: '/finance', label: 'Ver resumen' }; }
  if (/tarjeta|cvv|apag/.test(t)) return { text: 'En Tarjetas puedes apagarlas, cambiar límites y ver sus datos de prueba.', to: '/cards', label: 'Ir a Tarjetas' };
  if (/program|recib/.test(t)) return { text: 'Aquí tienes tus operaciones programadas.', to: '/scheduled', label: 'Ver programadas' };
  if (/env[ií]o r|m[oó]vil|amig/.test(t)) return { text: 'Elige un contacto y simula el envío.', to: '/quick', label: 'Envío rápido' };
  if (/transfer|envi|pagar/.test(t)) return { text: 'Te llevo a transferencias. Recuerda que es una simulación.', to: '/transfer', label: 'Transferir' };
  if (/ahorr|meta/.test(t)) return { text: 'Coach financiero reúne tus metas.', to: '/coach', label: 'Ir a Coach' };
  if (/cita|gestor|persona|ayuda/.test(t)) return { text: 'Tu gestora ficticia puede darte una cita de prueba.', to: '/manager', label: 'Ir a mi gestora' };
  return { text: 'Respondo por palabras clave, no con IA. Prueba con saldo, gastos, tarjeta, transferencia, ahorro o cita.' };
}

const INVALID = 'Escribe un importe válido.';
// Cada formulario devuelve un mensaje de error o nada si se ha guardado.
export const forms = {
  message: (v) => { if (!v.text?.trim()) return; data().messages.push({ me: true, text: v.text.trim() }, { me: false, text: 'Respuesta automática de la demo: he recibido tu mensaje. Si quieres, pide una cita ficticia.' }); commit(); },
  ask: (v) => { if (v.text?.trim()) actions.ask(v.text.trim()); },
  rename: (v, app) => { if (!v.name.trim()) return 'Escribe un nombre.'; bank.byId(data().accounts, v.id).name = v.name.trim(); app.done('Nombre guardado'); },
  movement: (v, app) => { Object.assign(bank.byId(data().movements, v.id), { category: v.category, note: v.note.trim() }); app.done('Movimiento actualizado'); },
  limit: (v, app) => { const a = parseAmount(v.amount); if (!(a >= 5000 && a <= 600000)) return 'Elige entre 50 y 6.000 €.'; bank.byId(data().cards, v.id).limit = a; app.done('Límite guardado'); },
  purchase: (v, app) => { const a = parseAmount(v.amount); if (!(a > 0)) return INVALID; const reason = bank.purchase(data(), bank.byId(data().cards, v.id), { place: v.place, amount: a }); app.done(reason ? `Rechazada: ${reason}` : 'Compra simulada'); },
  newCard: (v, app) => { const limit = parseAmount(v.amount); if (!v.name.trim()) return 'Escribe un nombre.'; if (!(limit >= 5000 && limit <= 600000)) return 'Elige un límite entre 50 y 6.000 €.'; const id = uid('v'); data().cards.push({ id, name: v.name.trim(), type: 'Virtual', last4: last4(), exp: '12/29', on: true, online: true, abroad: true, contactless: false, limit, theme: 'electric', accountId: 'main' }); app.done('Tarjeta virtual creada'); app.go(`/card/${id}`); },
  contact: (v, app) => { const name = v.name.trim(); if (name.length < 2) return 'Escribe un nombre.'; const p = { id: uid('c'), name, phone: '600 000 000', iban: `ES00 0000 0000 0000 0000 ${last4()}` }; data().contacts.push(p); Object.assign(ui().flow, { step: 2, name, iban: p.iban, error: '' }); app.done('Contacto ficticio creado'); },
  budget: (v, app) => { const a = parseAmount(v.amount); if (!(a > 0)) return INVALID; data().budgets[v.id] = a; app.done('Presupuesto guardado'); },
  newGoal: (v, app) => { const target = parseAmount(v.amount); if (!v.name.trim()) return 'Escribe un nombre.'; if (!(target > 0)) return INVALID; data().goals.push({ id: uid('g'), name: v.name.trim(), target, saved: 0 }); app.done('Meta creada'); },
  goal: (v, app) => { const e = bank.saveToGoal(data(), bank.byId(data().goals, v.id), parseAmount(v.amount)); if (e) return e; app.done('Aportación simulada'); },
  appointment: (v, app) => { if (!v.date || !fromIso(v.date)) return 'Elige un día.'; data().appointments.push({ id: uid('q'), date: v.date, time: v.time }); app.done('Cita ficticia confirmada'); },
  profile: (v, app) => { if (!v.name.trim()) return 'Escribe un nombre.'; Object.assign(data().user, { name: v.name.trim(), surname: v.surname.trim(), email: v.email.trim() }); app.done('Datos guardados'); },
};
