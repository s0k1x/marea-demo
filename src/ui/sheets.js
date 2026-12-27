// Paneles modales inferiores. `store.ui.sheet` tiene la forma "tipo" o "tipo:id".
import { store } from '../core/store.js';
import { esc, iso, addDays, dayLabel, euros } from '../core/format.js';
import { byId, balance } from '../domain/bank.js';
import { CATEGORIES, SHORTCUTS } from '../data/catalog.js';
import { MENU } from '../screens/home.js';
import { icon } from './icons.js';
import * as c from './components.js';

const input = (label, name, value = '', attrs = '') => `<label class="field"><span>${label}</span><input name="${name}" value="${esc(value)}" autocomplete="off" required ${attrs}></label>`;
const money = (label, value = '') => input(label, 'amount', value, 'inputmode="decimal" placeholder="0,00" maxlength="12"');
const form = (action, body, cta) => `<form data-form="${action}">${body}<div class="form-error"></div><button class="btn">${cta}</button></form>`;
const plain = (cents) => (cents ? euros(cents).replace(' €', '') : '');

const SHEETS = {
  menu: () => ['Menú', MENU.map(([t, items]) => `<h3>${t}</h3>${items.map(([title, ic, to]) => c.row({ ic, title, attrs: c.link(to) })).join('')}`).join('') + c.row({ ic: 'exit', title: 'Salir', attrs: c.act('lock') })],
  privacy: () => {
    const p = store.data.settings.privacy;
    return ['Modo discreto', [['visible', 'Modo visible', 'Los importes se ven siempre'], ['smart', 'Modo inteligente', 'Se ocultan al detectar otra mirada'], ['hidden', 'Modo oculto', 'Los importes no se ven nunca']].map(([id, t, s]) => `<button class="row pick" aria-pressed="${p === id}"${c.act('privacy', id)}><span class="row-main"><b>${t}</b><span>${s}</span></span><i class="radio"></i></button>`).join('')
      + (p === 'smart' ? c.button(store.ui.away ? 'Terminar simulación' : 'Simular otra mirada', c.act('away'), 'secondary') : '') + '<p class="hint">La demo no usa la cámara.</p>'];
  },
  shortcuts: () => ['Lo que más haces', `<p>Los cuatro primeros aparecen en Inicio.</p>${store.data.shortcuts.map((id, i) => c.row({ ic: SHORTCUTS[id].icon, title: SHORTCUTS[id].name, right: c.iconBtn('up', `Subir ${SHORTCUTS[id].name}`, c.act('shortcutUp', id) + (i ? '' : ' disabled')) })).join('')}`],
  wealth: () => ['Tu patrimonio', store.data.accounts.map((a) => c.row({ ic: 'briefcase', title: esc(a.name), right: c.money(balance(store.data, a.id)) })).join('') + c.row({ ic: 'target', title: 'Metas', right: c.money(store.data.goals.reduce((t, g) => t + g.saved, 0)) })],
  account: (id) => { const a = byId(store.data.accounts, id); return ['Datos de la cuenta', `<dl class="summary"><div><dt>Titular</dt><dd>${esc(store.data.user.name)} ${esc(store.data.user.surname)}</dd></div><div><dt>IBAN ficticio</dt><dd>${a.iban}</dd></div></dl>${c.button('Copiar IBAN', c.act('copy', a.iban))}${form('rename', `<input type="hidden" name="id" value="${id}">${input('Nombre de la cuenta', 'name', a.name, 'maxlength="24"')}`, 'Guardar nombre')}`]; },
  movement: (id) => {
    const m = byId(store.data.movements, id);
    return [esc(m.title), `<strong class="big">${c.money(m.amount, { sign: true })}</strong><dl class="summary"><div><dt>Fecha</dt><dd>${dayLabel(m.date)}</dd></div><div><dt>Tipo</dt><dd>${m.kind || 'Movimiento'}</dd></div></dl>${form('movement', `<input type="hidden" name="id" value="${m.id}"><label class="field"><span>Categoría</span><select name="category">${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${k === m.category ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label><label class="field"><span>Nota</span><input name="note" value="${esc(m.note)}" maxlength="80"></label>`, 'Guardar')}`];
  },
  limit: (id) => ['Límite mensual', form('limit', `<input type="hidden" name="id" value="${id}">${money('Importe entre 50 y 6.000 €', plain(byId(store.data.cards, id).limit))}`, 'Guardar límite')],
  purchase: (id) => ['Probar una compra', `<p>Comprueba cómo responden los ajustes de la tarjeta.</p>${form('purchase', `<input type="hidden" name="id" value="${id}"><label class="field"><span>Dónde</span><select name="place"><option value="store">Tienda física, sin contacto</option><option value="online">Tienda online</option><option value="abroad">En el extranjero</option></select></label>${money('Importe', '12,50')}`, 'Simular compra')}`],
  deleteCard: (id) => ['¿Eliminar esta tarjeta?', `<p>Se borrará la tarjeta virtual de la demo. Sus movimientos se conservan.</p>${c.button('Eliminar tarjeta', c.act('deleteCard', id), 'danger')}`],
  newCard: () => ['Crear tarjeta virtual', form('newCard', input('Nombre', 'name', 'Compras online', 'maxlength="22"') + money('Límite mensual', '200,00'), 'Crear tarjeta')],
  contact: () => ['Nuevo destinatario', `<p>Escribe un nombre inventado. Generamos un IBAN ficticio.</p>${form('contact', input('Nombre', 'name', '', 'maxlength="32"'), 'Continuar')}`],
  scheduled: (id) => { const s = byId(store.data.scheduled, id); return ['Operación programada', `<strong class="big">${c.money(s.amount)}</strong><p>${esc(s.name)} · ${dayLabel(s.date)}</p>${c.button('Cancelar operación', c.act('cancelScheduled', id), 'danger')}`]; },
  budget: (id) => [`Presupuesto: ${CATEGORIES[id].name}`, form('budget', `<input type="hidden" name="id" value="${id}">${money('Máximo al mes', plain(store.data.budgets[id]))}`, 'Guardar') + (store.data.budgets[id] ? c.button('Quitar presupuesto', c.act('removeBudget', id), 'secondary') : '')],
  newGoal: () => ['Nueva meta', form('newGoal', input('¿Para qué ahorras?', 'name', '', 'maxlength="30"') + money('¿Cuánto necesitas?'), 'Crear meta')],
  goal: (id) => ['Aportar a la meta', `<p>Sale de Cuenta Diaria: ${c.money(balance(store.data, 'main'))}</p>${form('goal', `<input type="hidden" name="id" value="${id}">${money('Importe')}`, 'Aportar')}${c.button('Eliminar meta', c.act('deleteGoal', id), 'secondary')}<p class="hint">Al eliminarla, lo ahorrado vuelve a Cuenta Diaria.</p>`],
  appointment: () => ['Pedir cita', form('appointment', `<label class="field"><span>Día</span><select name="date">${[1, 2, 3, 4, 5, 6, 7].map((n) => addDays(new Date(), n)).filter((d) => d.getDay() % 6).map((d) => `<option value="${iso(d)}">${dayLabel(iso(d))}</option>`).join('')}</select></label><label class="field"><span>Hora</span><select name="time"><option>10:00</option><option>12:30</option><option>16:00</option></select></label>`, 'Confirmar cita ficticia')],
  profile: () => { const u = store.data.user; return ['Datos personales', `<p>Usa solo datos inventados.</p>${form('profile', input('Nombre', 'name', u.name, 'maxlength="20"') + input('Apellidos', 'surname', u.surname, 'maxlength="40"') + input('Correo ficticio', 'email', u.email, 'maxlength="50"'), 'Guardar')}`]; },
  reset: () => ['¿Restablecer la demo?', `<p>Se borrarán los cambios guardados en este navegador.</p>${c.button('Restablecer', c.act('reset'), 'danger')}`],
  about: () => ['Sobre Marea', '<p>Marea es una marca ficticia. Esta demo independiente no pertenece a BBVA ni a ningún otro banco, y nadie la ha autorizado o respaldado.</p><p>No solicita credenciales, no se conecta a cuentas y no realiza pagos. Los datos se guardan solo en este navegador.</p>'],
};
export const sheetNames = Object.keys(SHEETS);
export function renderSheet(ref) {
  const [type, id] = ref.split(':');
  const [title, body] = SHEETS[type](id);
  return `<div class="backdrop"${c.act('close')}></div><section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><header><h2 id="sheet-title">${title}</h2><button class="icon-btn" aria-label="Cerrar"${c.act('close')}>${icon('close')}</button></header>${body}</section>`;
}
