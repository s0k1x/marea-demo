# Marea · aplicación bancaria de demostración

Marea es una **marca ficticia**. Este proyecto es un **proyecto independiente** y **no pertenece a BBVA ni a ninguna otra entidad**, ni cuenta con su autorización o respaldo. No solicita credenciales, no se conecta a cuentas reales y no realiza transferencias ni pagos. Todos los datos son inventados.

## Ver en GitHub Pages

1. Sube todo el contenido de este ZIP a la rama `main`.
2. En el repositorio: **Settings → Pages → Source: Deploy from a branch → Branch: `main` / `(root)`**.
3. Espera un minuto y abre la dirección que te indique GitHub.

El archivo `index.html` está en la raíz y usa rutas relativas, así que funciona tanto en la raíz del dominio como en una subcarpeta `/nombre-del-repo/`.

## Estructura

```
index.html            Arranque y punto de montaje
styles.css            Sistema visual completo (colores medidos de las capturas)
src/core/             Estado, persistencia local y utilidades puras
src/data/             Semilla de datos ficticios y catálogos
src/domain/           Reglas de negocio simuladas (sin red)
src/ui/               Componentes, iconos y paneles modales
src/screens/          Pantallas por área
src/app/              Rutas, acciones y arranque
```

No hay dependencias ni proceso de compilación: JavaScript modular nativo que el navegador ejecuta tal cual. Los datos se guardan en `localStorage`; se pueden borrar desde Configuración.

## Pantallas

Acceso sin claves, Inicio (Destacado y Tus productos), Buscador global, Cuenta y sus movimientos, Tarjetas con giro para ver el CVV de prueba, Ajustes de tarjeta, Transferencia y traspaso en tres pasos, Envío rápido, Operaciones programadas, Salud financiera con reparto por categorías y comparativa semestral, Detalle de categoría con presupuesto, Coach financiero y metas, Contratar, Ficha de producto con simulador de cuota, Buzón y documentos, Gestora con citas, Asistente Nia, Perfil y Configuración.

## Sistema visual medido

Los colores de superficie y del botón de acción se **muestrearon píxel a píxel** sobre las capturas de pantalla aportadas.

| Papel | Valor |
| --- | --- |
| Fondo | `#000518` |
| Superficie | `#13182B` |
| Superficie elevada | `#1B2136` |
| Barra inferior | `#0F1427` |
| Acción | `#94C6F9` |
| Texto sobre acción | `#001391` |
| Verde (ingresos) | `#9CE67E` |
| Rojo (gastos) | `#FF8585` |

Tipografía: serif para titulares (no pude usar Tiempos BBVA, es propietaria) y la fuente del sistema para la interfaz. Radio 16 px en componentes y 24 px en paneles; espaciado base de 16 px y 32 px.

## Referencias

Documentación pública de BBVA: [novedades de la app](https://www.bbva.es/personas/apps/bbva-espana/novedades.html), [pagos rápidos](https://www.bbva.es/general/banca-sencilla/pagos-rapidos.html), [manual de marca](https://brand.bbvaexperience.com/wp-content/uploads/2026/09/BBVA%20-%20Brandbook_ENG.pdf) y las dieciséis capturas de pantalla aportadas por la persona que encargó el proyecto.

## Lo que falta

- **No he podido probar la aplicación en un navegador.** En el entorno donde se construyó no hay navegador ni red, así que no hay capturas de la app terminada ni comparación visual con las referencias.
- La distribución exacta, los espaciados y la iconografía son **aproximaciones**: están medidos sobre 16 capturas, no sobre el conjunto de la aplicación.
- Las animaciones son propias y no reproducen las transiciones reales, que no pude observar en movimiento.
- No he implementado los módulos de Inversión, cifrado ni Bizum NFC por falta de referencia visual suficiente.
