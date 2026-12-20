# Invitación de boda · Sandra & José Joaquín

Primera versión visual de la invitación web. Fecha de la boda: **24 de abril de 2027**.

## Ver la web

Es una web estática: abre `index.html` en el navegador o despliega el repositorio en Cloudflare Pages.

## Fotografías

Crea una carpeta `assets` en la raíz y añade las imágenes con estos nombres (puedes sustituirlas por otras; si cambias los nombres, actualiza las rutas en `index.html`):

- `portada.jpg` — imagen principal de la pareja.
- `iglesia.jpg` — iglesia / ceremonia.
- `celebracion.jpg` — espacio del banquete o celebración.
- `finca.jpg` — imagen del lugar del banquete.
- `pareja-1.jpg`, `pareja-2.jpg`, `pareja-3.jpg` — galería.

Por ahora se muestran bloques de reserva para que la estructura y proporciones se puedan revisar antes de incorporar las fotografías definitivas.

## Estado actual

- Diseño responsive para móvil, tablet y escritorio.
- Navegación móvil.
- Animaciones de aparición al hacer scroll y línea temporal progresiva.
- Cuenta atrás para el 24/04/2027.
- Formulario de confirmación maquetado con campos condicionales.

**Importante:** el formulario todavía no guarda ni envía respuestas. Es solo la interfaz visual. La siguiente fase será conectar un backend seguro (Cloudflare Workers + D1), autenticación privada del panel de Sandra y José Joaquín, gestión manual de confirmaciones y exportación Excel. Los horarios y direcciones están marcados como pendientes y no se han inventado.
