// Datos ficticios deterministas, generados en relación con la fecha de primer uso.
import { iso } from '../core/format.js';

const SHOPS = {
  super: ['Mercado Olmo', 'Despensa Norte', 'Frutería Lola'],
  ocio: ['Café Brújula', 'Taberna Quince', 'Cine Alameda', 'Pizzería Forno'],
  transporte: ['Metro y bus', 'Taxi Ciudad', 'Gasolinera Ruta 7'],
  compras: ['Librería Tinta', 'Moda Lienzo', 'Casa Tornillo'],
  salud: ['Farmacia Sol', 'Fisio Centro'],
};
const RANGE = { super: [1200, 7800], ocio: [350, 4600], transporte: [240, 5200], compras: [1200, 8900], salud: [600, 4500] };
const WEIGHTS = ['super', 'super', 'super', 'ocio', 'ocio', 'ocio', 'transporte', 'transporte', 'compras', 'salud'];

export function createSeed(now) {
  let s = 20417;
  const rnd = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  const between = (a, b) => Math.round(a + rnd() * (b - a));
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const today = iso(now);
  const movements = [];
  let n = 0;
  const add = (date, title, amount, category, extra = {}) => {
    if (iso(date) > today) return;
    movements.push({ id: `m${n++}`, date: iso(date), title, amount, category, accountId: 'main', cardId: null, note: '', ...extra });
  };

  for (let back = 5; back >= 0; back--) {
    const at = (day) => new Date(now.getFullYear(), now.getMonth() - back, day);
    add(at(1), 'Alquiler piso', -78000, 'hogar', { kind: 'Transferencia' });
    add(at(1), 'Aportación mensual', -20000, 'traspaso');
    add(at(1), 'Aportación mensual', 20000, 'traspaso', { accountId: 'savings' });
    add(at(3), 'Gimnasio Pulso', -3490, 'salud', { kind: 'Recibo' });
    add(at(5), 'Energía Clara', -between(4200, 7600), 'hogar', { kind: 'Recibo' });
    add(at(8), 'Fibra Onda', -3990, 'hogar', { kind: 'Recibo' });
    add(at(12), 'Música Sin Pausa', -1099, 'suscripciones', { cardId: 'credit', accountId: null });
    add(at(15), 'Vídeo Plató', -899, 'suscripciones', { cardId: 'credit', accountId: null });
    add(at(25), 'Nómina Estudio Faro', 234050, 'nomina', { kind: 'Nómina' });
    const days = new Date(now.getFullYear(), now.getMonth() - back + 1, 0).getDate();
    for (let i = 0; i < 24; i++) {
      const cat = pick(WEIGHTS);
      const credit = cat === 'compras';
      add(at(between(1, days)), pick(SHOPS[cat]), -between(...RANGE[cat]), cat,
        { cardId: credit ? 'credit' : 'debit', accountId: credit ? null : 'main', kind: 'Compra con tarjeta' });
    }
  }
  add(now, 'Café Brújula', -420, 'ocio', { cardId: 'debit', kind: 'Compra con tarjeta' });

  return {
    version: 1,
    user: { name: 'Alba', surname: 'Serrano Vidal', email: 'alba@ejemplo.invalid' },
    accounts: [
      { id: 'main', name: 'Cuenta Diaria', opening: 246310, iban: 'ES00 0000 0000 0000 0000 4821' },
      { id: 'savings', name: 'Cuenta Ahorro', opening: 684000, iban: 'ES00 0000 0000 0000 0000 7350' },
    ],
    cards: [
      { id: 'debit', name: 'Débito Marea', type: 'Débito', last4: '4821', exp: '09/30', on: true, online: true, abroad: true, contactless: true, limit: 120000, theme: 'serene', accountId: 'main' },
      { id: 'credit', name: 'Crédito Marea', type: 'Crédito', last4: '9076', exp: '04/31', on: true, online: true, abroad: false, contactless: true, limit: 200000, theme: 'midnight', accountId: null },
      { id: 'virtual', name: 'Virtual compras', type: 'Virtual', last4: '3318', exp: '01/29', on: true, online: true, abroad: true, contactless: false, limit: 30000, theme: 'electric', accountId: 'main' },
    ],
    contacts: [
      { id: 'c1', name: 'Lucía Prado', phone: '600 000 101', iban: 'ES00 0000 0000 0000 0000 1101' },
      { id: 'c2', name: 'Marcos Gil', phone: '600 000 102', iban: 'ES00 0000 0000 0000 0000 1102' },
      { id: 'c3', name: 'Irene Costa', phone: '600 000 103', iban: 'ES00 0000 0000 0000 0000 1103' },
      { id: 'c4', name: 'Hugo Navas', phone: '600 000 104', iban: 'ES00 0000 0000 0000 0000 1104' },
      { id: 'c5', name: 'Marta Rey (casera)', phone: '600 000 105', iban: 'ES00 0000 0000 0000 0000 1105' },
    ],
    movements,
    scheduled: [],
    goals: [
      { id: 'g1', name: 'Viaje a Lisboa', target: 120000, saved: 46000 },
      { id: 'g2', name: 'Fondo de emergencia', target: 500000, saved: 185000 },
    ],
    budgets: { super: 45000, ocio: 25000, compras: 20000 },
    notices: [
      { id: 'n1', date: today, title: 'Pago con tarjeta', text: 'Compra de 4,20 € en Café Brújula.', read: false, to: '/card/debit' },
      { id: 'n2', date: today, title: 'Tu resumen está listo', text: 'Consulta en qué has gastado este mes.', read: false, to: '/finance' },
      { id: 'n3', date: today, title: 'Protege tus datos', text: 'Prueba el modo discreto desde Inicio.', read: true, to: '/settings' },
    ],
    messages: [{ id: 'q1', me: false, text: 'Hola, Alba. Soy Clara, tu gestora ficticia. ¿En qué te ayudo?' }],
    appointments: [],
    today: [
      { id: 't1', contactId: 'c5', amount: 78000, concept: 'Alquiler' },
      { id: 't2', contactId: 'c2', amount: 2500, concept: 'Clase de guitarra' },
    ],
    shortcuts: ['rapido', 'transferir', 'tarjetas', 'traspaso', 'gastos', 'programadas', 'metas', 'documentos'],
    settings: { privacy: 'visible', payments: true, receipts: true, offers: false },
  };
}
