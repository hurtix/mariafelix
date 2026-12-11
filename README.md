# Menú María Félix

Menú digital estático de María Félix (comida mexicana), publicado en `mariafelix.online`.
HTML + CSS + JS plano, sin build ni npm. Solo Google Fonts por CDN (sin librerías JS).

## Editar el menú

**El cliente** edita una Google Sheet con dos pestañas. Los cambios se ven en el sitio en unos minutos (Google cachea hasta 5 min).

- `Productos`: columnas `Categoría | Producto | Descripción | Precio`. La categoría debe ser uno de los nombres existentes (lista desplegable); el precio, un número en pesos (`22000`).
- `Config`: tabla `Clave | Valor` con `horario`, `menu_del_dia_item` (una fila por plato), `menu_del_dia_precio` y `menu_del_dia_nota` (una fila por nota). Los vacíos se ignoran; sin platos, el menú del día se oculta.

Las filas inválidas (categoría inexistente, precio no numérico, sin nombre) se omiten y se avisan en la consola del navegador. Las URLs de la hoja están en `menu-script.js` (`HOJA`); si se recrea la hoja o las pestañas, hay que actualizarlas ahí (Archivo → Compartir → Publicar en la web → CSV).

**El desarrollador** edita [`menu.json`](menu.json), que es también el **respaldo**: si la hoja no responde en 4 s o no trae productos válidos, el sitio usa los productos, menú del día y horario de `menu.json`. Conviene mantenerlo razonablemente al día.

Las **categorías** (con su icono) solo viven en `menu.json`; el cliente no las edita. Para agregar una:

```json
{ "id": "ensaladas", "nombre": "Ensaladas", "titulo": "ENSALADAS", "icono": "img/icono/icono-5.svg" }
```

- El orden del arreglo es el orden en pantalla. `nombre` es el texto del carrusel (y el que se usa en la hoja) y `titulo` el encabezado de la sección.
- Opcional: `"imagenTitulo": "img/elChavo.png"` muestra una imagen en lugar del título decorado.
- Una categoría sin productos no se muestra. Después de crearla, agregar su nombre a la lista desplegable de la hoja.

Formato de un producto en `menu.json` (`categoria` es el `id`; `precio` un entero en pesos):

```json
{ "categoria": "entradas", "producto": "NACHOS", "descripcion": "Con queso y frijoles", "precio": 18000 }
```

## Probar en local

`fetch` no funciona con `file://`, hay que servir la carpeta:

```bash
python3 -m http.server 8000   # o: npx serve
```

Abrir http://localhost:8000.

## Despliegue

Cloudflare Pages conectado a `hurtix/mariafelix`. Build command vacío y output directory `/`.
Cada push a `main` publica el sitio.
