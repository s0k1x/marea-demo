// Catálogos estáticos: categorías, atajos y productos.
export const CATEGORIES = {
  nomina: { name: 'Nómina', icon: 'briefcase', color: '#88E783' },
  hogar: { name: 'Hogar', icon: 'home', color: '#001391' },
  super: { name: 'Supermercado', icon: 'cart', color: '#85C8FF' },
  ocio: { name: 'Ocio y restaurantes', icon: 'food', color: '#9694FF' },
  transporte: { name: 'Transporte', icon: 'bus', color: '#8BE1E9' },
  compras: { name: 'Compras', icon: 'bag', color: '#FFE761' },
  salud: { name: 'Salud y deporte', icon: 'heart', color: '#2B7BF4' },
  suscripciones: { name: 'Suscripciones', icon: 'play', color: '#118C97' },
  envios: { name: 'Envíos', icon: 'send', color: '#53A9EF' },
  ahorro: { name: 'Ahorro', icon: 'target', color: '#9CE67E' },
  traspaso: { name: 'Traspaso', icon: 'swap', color: '#E2E6EA' },
};

export const SHORTCUTS = {
  rapido: { name: 'Envío rápido', icon: 'bolt', to: '/quick' },
  transferir: { name: 'Transferir', icon: 'send', to: '/transfer' },
  tarjetas: { name: 'Tarjetas', icon: 'card', to: '/cards' },
  traspaso: { name: 'Traspaso', icon: 'swap', to: '/transfer/own' },
  programadas: { name: 'Programadas', icon: 'calendar', to: '/scheduled' },
  gastos: { name: 'Mis gastos', icon: 'chart', to: '/finance' },
  metas: { name: 'Metas', icon: 'target', to: '/coach' },
  documentos: { name: 'Documentos', icon: 'doc', to: '/inbox/docs' },
};

export const PRODUCTS = [
  { id: 'virtual', group: 'Tarjetas', name: 'Tarjeta virtual', text: 'Para comprar por internet con un límite que tú decides.', icon: 'card', points: ['Alta al instante en la demo', 'Límite mensual ajustable', 'Se apaga cuando quieras'], cta: 'Crear tarjeta' },
  { id: 'savings', group: 'Cuentas', name: 'Cuenta de ahorro', text: 'Separa tu dinero del día a día.', icon: 'target', points: ['Sin importe mínimo', 'Traspasos inmediatos', 'Rentabilidad no simulada'], cta: 'Abrir cuenta' },
  { id: 'loan', group: 'Financiación', name: 'Préstamo personal', text: 'Calcula una cuota orientativa.', icon: 'euro', points: ['Simulador interactivo', 'Importe entre 1.000 y 60.000 €', 'Entre 12 y 96 meses'], cta: 'Calcular cuota' },
  { id: 'home', group: 'Seguros', name: 'Seguro de hogar', text: 'Protección para tu casa y lo que hay dentro.', icon: 'home', points: ['Daños por agua', 'Robo y vandalismo', 'Asistencia en el hogar'], cta: 'Me interesa' },
  { id: 'fund', group: 'Inversión', name: 'Fondo de inversión', text: 'Una cartera diversificada según tu perfil.', icon: 'chart', points: ['Producto ficticio', 'Puede haber pérdidas en un producto real', 'Sin operativa en la demo'], cta: 'Me interesa' },
];
