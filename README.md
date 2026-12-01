# DJ SMITH — sitio inmersivo

Sitio estático (HTML + CSS + JS, sin build). Se sube tal cual a cualquier hosting.

## Qué trae

- **Pantalla de entrada** con el logo vectorizado y dos botones: *Entrar con sonido*
  (arranca la mixtape "Turn Up" desde SoundCloud) o *Entrar en silencio*.
  Los navegadores bloquean el audio sin un clic previo: por eso la puerta existe.
- **Aviso de cookies** real. SoundCloud e Instagram sólo se cargan si la persona acepta.
  Si elige "solo lo esencial", el sitio funciona igual y cada reel pide permiso puntual.
  La decisión se guarda en `localStorage` (`smith_consent_v1`).
- **Color por scroll**: las fotos entran en duotono amarillo/negro y recuperan su color
  solas conforme pasan por la pantalla. Sin hover, también en celular.
- **Carrusel 3D de reels** (8 reels de Instagram) estilo coverflow: la tarjeta del centro
  se reproduce, las laterales quedan giradas y apagadas. Flechas, teclado y swipe.
- **Ruta horizontal anclada** con 8 paradas (GSAP ScrollTrigger). En pantallas < 880 px
  se convierte en carrusel con scroll lateral.
- **Bloque claro** (crema) para el manifiesto y las cifras, que rompe el negro a la mitad.
- Agenda y mixtapes salen de **Supabase**; si la base falla, el sitio nunca queda en blanco.
- Formulario de contrataciones → Supabase, con respaldo a WhatsApp.

## Estructura

```
index.html        marca SVG incrustada + todas las secciones
css/style.css     sistema visual completo
js/data.js        configuración, lista de reels y contenido de respaldo
js/app.js         animaciones, carrusel, cookies, reproductor, Supabase
img/              fotos tratadas (WebP) + portadas de reels + logo
supabase/schema.sql
vercel.json       cabeceras y caché
```

## Deploy en Vercel

El proyecto **djsmith-cr** ya existe en la cuenta. Para publicar:

1. Entrar a vercel.com/new
2. Arrastrar la carpeta `djsmith-cr` completa (o hacer "Deploy" sobre el proyecto existente)
3. No hay framework ni build: *Other*, sin build command, output = raíz

Después, en *Settings → Deployment Protection*, apagar la protección para que la URL
sea pública.

## Supabase

Proyecto `djsmith-cr` (`hdikgthuxtyplhhnexlm`), ya conectado en `js/data.js`
con la llave publishable y RLS activo (lectura pública, escritura sólo en
`contrataciones`). Tablas: `mixes`, `shows`, `contrataciones`.
Hay además un bucket `media` público de sólo lectura, por si más adelante
se quieren servir las fotos desde ahí.

## Para confirmar con Smith

Los posts muestran que estuvo en noches donde sonaron Kybba, Busy Signal y Mr. Vegas,
pero no que haya abierto para ellos. El texto de la sección "Hoy" lo dice así a
propósito. Si sí abrió para alguno, se cambia y pasa a ser una credencial fuerte.

La agenda arranca vacía a propósito: se llena desde Supabase con fechas reales.
