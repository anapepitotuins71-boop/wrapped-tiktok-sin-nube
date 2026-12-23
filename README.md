# Wrapped de TikTok, sin nube ✳

**¿Te da miedo que una web se quede con tus datos solo por darte tu Wrapped de TikTok?**
Aquí no entregas nada: tu archivo se abre en tu propio navegador y se convierte en historias animadas, cada una con su propio diseño, frases que dependen de tus números y música generada en el momento.

**[Abrir la página](https://anapepitotuins71-boop.github.io/wrapped-tiktok-sin-nube/)** · [English](#english)

## Cómo usarlo

1. En TikTok: **Perfil → ☰ → Ajustes y privacidad → Cuenta → Descargar tus datos**.
2. Pide **todos los datos** en formato **JSON** (TXT no sirve).
3. Cuando esté listo, descárgalo. Caduca a los 4 días.
4. Carga el `.zip` en la página, sin abrirlo.

## Privacidad, y cómo comprobarla

- No hay servidor propio, cuentas, base de datos, analítica ni cookies.
- La página declara `connect-src 'none'`: el navegador le bloquea las peticiones de datos.
- Tu archivo vive en memoria; al cerrar las historias se descarta.
- Solo se guarda lo que tú descargas: la imagen o un resumen en JSON.
- La imagen no lleva búsquedas ni comentarios. El resumen JSON **sí** lleva tus búsquedas y palabras más repetidas: revísalo antes de compartirlo.
- Mensajes directos, correo, teléfono, IPs, dispositivos y publicidad no se leen.
- La página se sirve desde GitHub Pages, que como cualquier alojamiento ve la visita (tu IP), pero no tu archivo.

Para verificarlo: abre las herramientas del navegador, pestaña *Red*, y carga tu archivo. O desconecta internet después de abrir la página.

## Cómo se leen los datos

- Las fechas del archivo están en **UTC**; se convierten a tu hora local antes de calcular horas y días.
- TikTok **no** guarda la duración de los videos ni quién los creó. El tiempo es una **estimación** a partir de las pausas entre videos (más de 5 minutos cierra una sesión), y no hay «top creadores».
- El tono de los comentarios sale de emojis y palabras sueltas: es una pista, no un diagnóstico.
- «Tus palabras» usa los títulos de los videos si tu archivo los trae; si no, lo que escribiste al buscar y comentar.
- Tu personaje sale de tus dos hábitos más marcados (12 × 11 combinaciones, más «Nube zen»).
- Se admiten el formato actual (`Your Activity`…) y el antiguo (`Activity`…).

TikTok cambia su archivo sin avisar. Si algo sale vacío o raro, abre un *issue* con los **nombres de las secciones**, nunca con tu archivo.

## Desarrollo

Sin dependencias ni compilación. Los objetos 3D y las telas se calculan en un *fragment shader* ([js/gl.js](js/gl.js)); las frases están en [js/voice.js](js/voice.js).

```bash
npm start   # http://localhost:8321
npm test    # pruebas del lector (Node 20+)
```

## English

**Worried a website will keep your data just to give you your TikTok Wrapped?**
Here you hand over nothing: your export is opened in your own browser and turned into animated stories.
Request your data from TikTok in **JSON** format and load the `.zip`. No server, database, analytics or cookies;
the page's content policy blocks data requests. Watch time is an estimate, and dates are converted from UTC.

## Licencia

Código: [MIT](LICENSE). Tipografía Google Sans Flex: [OFL](fonts/OFL.txt).
Proyecto independiente, sin relación con TikTok, ByteDance ni Spotify.
