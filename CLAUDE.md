# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Menú digital estático del restaurante María Félix, publicado en `mariafelix.online` (Worker de Cloudflare con assets estáticos, desplegado a mano con `wrangler deploy --name mariafelix --assets <carpeta>` desde una copia limpia del commit; sin conexión a Git; repo `hurtix/mariafelix`, rama `main`). HTML + CSS + JS plano. Sin npm ni framework: no introducir ninguno. Comentarios y textos en español, con tildes y ñ correctas.

## Comandos

```bash
python3 -m http.server 8000   # o: npx serve. fetch() no funciona con file://
```

No hay build, linter ni tests. Verificar a mano en el navegador (viewport móvil, ~414px): 10 categorías, 65 productos, precios como `22.000`, consola sin errores y los enlaces del carrusel con scroll a la sección (offset de 100px).

## Arquitectura

```
menu.json        # categorias (solo viven aquí) + respaldo de productos, menuDelDia, horario
index.html       # esqueleto vacío: #carrusel (pista con scroll-snap), #menu (secciones), #horario
menu-script.js   # fetch('menu.json') -> renderiza carrusel + secciones -> activa los botones del carrusel
style.css        # estilos propios; ya no hay Bootstrap ni jQuery
```

- Flujo: `menu-script.js` carga `menu.json`, luego `aplicarHoja()` superpone productos/menú del día/horario leídos de las pestañas `Productos` y `Config` de una Google Sheet publicada como CSV (URLs en la constante `HOJA`). Cada pestaña cae por separado a `menu.json` si falla o tiene un timeout de 4 s. Las filas inválidas se omiten con `console.warn` y la categoría en la hoja se enlaza por `nombre` (sin mayúsculas/tildes). El render espera a la hoja (hasta 4 s); no se pinta antes el respaldo.
- `menu-script.js` construye todo con `createElement`/`textContent` (los datos nunca se insertan como HTML). Los botones del carrusel se activan después de renderizar los slides.
- Los productos referencian la categoría por `id` (`"categoria": "entradas"`), no por nombre. El orden de `categorias` es el orden en pantalla y el del carrusel. Una categoría sin productos no se renderiza; un producto con categoría inexistente se descarta y se avisa con `console.warn`.
- `precio` es un entero en pesos; el formato `22.000` lo hace `toLocaleString('es-CO')`.
- "Menú del día" es una sección y un slide extra que no está en `categorias`: se genera desde `menuDelDia` (incluye `icono`). Con `precio: null` no se muestra precio.
- Una categoría puede llevar `imagenTitulo` (hoy "Para los chavitos" con `img/elChavo.png`) y entonces usa un título simple en lugar de `h1.deco`.
- Si `fetch` falla se oculta la barra y se muestra "No se pudo cargar el menú".
- Preloader: mientras se lee la hoja, `iniciarPreloader` recorre los iconos de las categorías (una vuelta, negro, sin círculo) y luego el menú entra con fade-in (`.aparece`).
- Barra de categorías: su animación va ligada al scroll con la variable `--p` (0 grande, 1 compacta/pegada), calculada en `actualizarBarra`; el CSS interpola todo con `calc()`. Al pegarse aparece el logo y el nombre pasa a texto curvo SVG (`crearArco`). El scroll-spy marca `.activo` en el slide actual.
- El scroll suave es nativo, con delegación de eventos sobre `document` porque los enlaces se generan dinámicamente.

## Reglas a respetar

- Mantener el crédito de Gorilabs al pie de `index.html` (enlace con el SVG inline y "Hecho en Popayán", clases `credito-*`). Ya no es un iframe; sin clases Tailwind.
- No cambiar el diseño visual. Las clases del producto (`item-producto`, `item-fila`, `item-titulo`, `item-precio`, `descripcion`) y `deco` son las que usa el CSS. Tras tocar CSS o render, comparar capturas antes/después.
- Textos del menú tal cual (mayúsculas, tildes, `PA' TAQUIAR!`, etc.); no "corregirlos".
- `.DS_Store` está en `.gitignore`.

## Edición por el cliente

El cliente edita la hoja (sin GitHub; Decap CMS descartado por eso). Contrato de la hoja y de `menu.json` en el README. No romper nunca el sitio por datos malos de la hoja: omitir la fila y avisar. `plantilla-hoja/` (ignorada por git) tiene los CSV para recrear la hoja.
