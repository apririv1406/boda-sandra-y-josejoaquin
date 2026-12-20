# Invitación de boda · Sandra & José Joaquín

Web de invitación y gestión de confirmaciones para la boda del **24 de abril de 2027**.

## Estructura

- `index.html`, `styles.css`, `script.js`: invitación pública.
- `admin.html`, `admin.css`, `admin.js`: panel privado de gestión.
- `worker/index.js`: API para recibir y administrar confirmaciones.
- `worker/schema.sql`: esquema de la base de datos D1.
- `wrangler.toml`: configuración de Cloudflare Worker, assets y D1.

## Configuración de Cloudflare

1. Crea una base de datos D1 llamada `boda-sandra-y-josejoaquin`.
2. Copia el identificador de D1 en `database_id` dentro de `wrangler.toml`.
3. Ejecuta el esquema SQL:
   ```bash
   npx wrangler d1 execute boda-sandra-y-josejoaquin --remote --file=worker/schema.sql
   ```
4. Configura los secretos del Worker. Usa una contraseña larga y exclusiva para el panel y una clave aleatoria diferente para firmar sesiones:
   ```bash
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put SESSION_SECRET
   ```
5. Despliega:
   ```bash
   npx wrangler deploy
   ```

El panel privado estará en `/admin.html`. Sandra y José Joaquín compartirán la misma contraseña. La sesión dura 12 horas y se guarda únicamente en la sesión actual del navegador.

## Funcionalidades

- Formulario público conectado a la API.
- Respuestas guardadas en D1.
- Panel privado con resumen, búsqueda y filtros.
- Edición y eliminación de respuestas.
- Exportación CSV compatible con Excel (UTF-8).
- API protegida con token HMAC firmado y caducidad.

## Fotografías

Crea una carpeta `assets` y añade:

- `portada.jpg`
- `iglesia.jpg`
- `celebracion.jpg`
- `finca.jpg`
- `pareja-1.jpg`, `pareja-2.jpg`, `pareja-3.jpg`

Las ubicaciones y horarios se han mantenido según los datos facilitados. Revisa los enlaces de mapas antes de compartir la invitación.

## Privacidad y puesta en producción

El panel no aparece en la navegación pública y lleva la directiva `noindex`, pero la protección real depende de la autenticación del Worker, no de ocultar la URL. Antes de compartir el enlace, configura los secretos y crea la base de datos D1. La API no expone las respuestas a visitantes sin sesión.
