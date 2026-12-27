// Tabla de rutas. La ruta vive en el hash, por lo que funciona sin servidor.
import * as home from '../screens/home.js';
import * as money from '../screens/money.js';
import * as more from '../screens/more.js';

const ROUTES = [
  ['/quick', home.quick], ['/quick/:id', money.quickSend],
  ['/home', home.home, 'home'], ['/search', home.search],
  ['/account/:id', money.account], ['/cards', money.cards], ['/card/:id', money.card], ['/card/:id/settings', money.cardSettings],
  ['/transfer', money.transfer], ['/transfer/:own', money.transfer], ['/scheduled', money.scheduled],
  ['/finance', more.finance, 'finance'], ['/category/:id', more.category], ['/coach', more.coach],
  ['/products', more.products, 'products'], ['/product/:id', more.product],
  ['/inbox', more.inbox, 'inbox'], ['/inbox/:tab', more.inbox, 'inbox'],
  ['/manager', more.manager, 'manager'], ['/nia', more.nia], ['/profile', more.profile], ['/settings', more.settings],
];
export function resolve(path) {
  const parts = path.split('/').filter(Boolean);
  for (const [pattern, screen, nav] of ROUTES) {
    const want = pattern.split('/').filter(Boolean);
    if (want.length !== parts.length) continue;
    const params = {};
    if (want.every((w, i) => (w[0] === ':' ? (params[w.slice(1)] = decodeURIComponent(parts[i])) : w === parts[i]))) return { screen, params, nav };
  }
  return null;
}
