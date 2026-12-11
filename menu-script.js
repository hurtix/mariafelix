// Construye el carrusel de categorías y las secciones del menú.
// Fuentes de datos:
//  - menu.json: categorías (con iconos) y respaldo completo de productos, menú del día y horario.
//  - Google Sheets (publicado como CSV): productos, menú del día y horario. El cliente edita la hoja.
// Si la hoja no responde o no trae productos válidos, se usa lo que haya en menu.json.

const RUTA_MENU = 'menu.json';
const HOJA_BASE = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTZU5J12q532kBYt0R9TKzu3yb5ZPeRXDQ5OgtYmq5gniAU2aUTc4MNsbmPDWd3MaytDU6TyZ0HhfU9/pub';
const HOJA = {
    productos: `${HOJA_BASE}?gid=747895832&single=true&output=csv`, // pestaña "Productos"
    config: `${HOJA_BASE}?gid=1601039260&single=true&output=csv`,    // pestaña "Config"
};
const TIEMPO_MAXIMO_HOJA = 4000; // ms; pasado ese tiempo se usa el respaldo

// Crea un elemento con clase y texto opcionales (textContent evita inyectar HTML desde los datos)
const el = (tag, clase, texto) => {
    const nodo = document.createElement(tag);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
};

// 22000 -> "22.000"
const formatearPrecio = (precio) => Number(precio).toLocaleString('es-CO');

// Imagen decorativa (alt vacío: el texto del enlace ya describe el slide)
const crearIcono = (src, ancho) => {
    const img = el('img');
    img.src = src;
    img.alt = '';
    img.width = ancho;
    return img;
};

// Nombre curvo alrededor del círculo (solo se ve con la barra pegada). Medidas en unidades del viewBox 70×70,
// donde el círculo del icono tiene radio 24. El texto sigue el arco inferior, con las letras hacia el centro.
const SVG_NS = 'http://www.w3.org/2000/svg';
const RADIO_ARCO = 33.3; // línea base del texto: radio del círculo (24) + holgura (3) + altura de mayúscula (~6)
const crearArco = (id, nombre) => {
    const svgEl = (tag, atributos) => {
        const nodo = document.createElementNS(SVG_NS, tag);
        Object.entries(atributos).forEach(([k, v]) => nodo.setAttribute(k, v));
        return nodo;
    };
    const r = RADIO_ARCO;
    const svg = svgEl('svg', { class: 'slide-arco', viewBox: '0 0 70 70', 'aria-hidden': 'true' });
    // Circunferencia completa que arranca a la izquierda y baja en sentido antihorario: el 25 % es el punto más bajo
    svg.append(svgEl('path', {
        id: `arco-${id}`,
        d: `M ${35 - r} 35 A ${r} ${r} 0 1 0 ${35 + r} 35 A ${r} ${r} 0 1 0 ${35 - r} 35`,
        fill: 'none',
    }));
    const texto = svgEl('text', {});
    const sobreArco = svgEl('textPath', { href: `#arco-${id}`, startOffset: '25%', 'text-anchor': 'middle' });
    sobreArco.textContent = nombre;
    texto.append(sobreArco);
    svg.append(texto);
    return svg;
};

// Si un nombre es demasiado largo para su arco (~240°), se comprime para que no se cierre sobre sí mismo
const ajustarArcos = () => {
    const maximo = 2 * Math.PI * RADIO_ARCO * (240 / 360);
    document.querySelectorAll('.slide-arco textPath').forEach((tp) => {
        if (tp.getComputedTextLength() > maximo) {
            tp.setAttribute('textLength', maximo.toFixed(1));
            tp.setAttribute('lengthAdjust', 'spacingAndGlyphs');
        }
    });
};

// Slide del carrusel: enlace a la sección con su icono y nombre
const crearSlide = (id, icono, nombre) => {
    const slide = el('div', 'slide-categoria');
    const enlace = el('a');
    enlace.href = `#${id}`;
    // El círculo (fondo y borde) es el span; el filtro del estado activo solo afecta a la imagen
    const circulo = el('span', 'slide-icono');
    circulo.append(crearIcono(icono, 50));
    enlace.append(circulo, el('span', 'slide-nombre', nombre.replace(/ Y /gi, ' Y\u00a0')), crearArco(id, nombre));
    slide.append(enlace);
    return slide;
};

// Producto: título + precio en una fila y la descripción debajo
const crearProducto = (p) => {
    const item = el('div', 'item-producto');
    const fila = el('div', 'item-fila');
    const puntos = el('span', 'item-puntos');
    puntos.setAttribute('aria-hidden', 'true'); // decorativo
    fila.append(el('span', 'item-titulo', p.producto), puntos, el('span', 'item-precio', formatearPrecio(p.precio)));
    item.append(fila, el('span', 'descripcion', p.descripcion));
    return item;
};

// Sección de una categoría con sus productos
const crearSeccion = (categoria, productos) => {
    const seccion = el('div', 'seccion');
    seccion.id = categoria.id;
    if (categoria.imagenTitulo) {
        // Categoría con imagen en lugar del título decorado (p. ej. "Para los chavitos")
        seccion.classList.add('seccion-imagen');
        const img = el('img');
        img.src = categoria.imagenTitulo;
        img.alt = '';
        img.width = 150;
        seccion.append(img, el('h1', '', categoria.titulo));
    } else {
        seccion.append(el('h1', 'deco', categoria.titulo));
    }
    seccion.append(...productos.map(crearProducto));
    return seccion;
};

// Menú del día: lista de platos, precio opcional y notas opcionales
const crearMenuDelDia = (menuDelDia) => {
    const seccion = el('div', 'seccion menu-del-dia');
    seccion.id = 'menu-del-dia';
    seccion.append(el('h1', 'deco', 'MENÚ DEL DÍA'));
    const caja = el('div', 'menu-del-dia-caja');
    const lista = el('ul');
    menuDelDia.items.forEach((texto) => lista.append(el('li', '', texto)));
    caja.append(lista);
    if (menuDelDia.precio !== null && menuDelDia.precio !== undefined) {
        caja.append(el('span', 'menu-del-dia-precio', `$ ${formatearPrecio(menuDelDia.precio)}`));
    }
    (menuDelDia.notas || []).forEach((nota) => caja.append(el('span', 'menu-del-dia-nota', nota)));
    seccion.append(caja);
    return seccion;
};

// Botones del carrusel: desplazan la pista y se ocultan en los extremos (o si todo cabe)
const iniciarCarrusel = () => {
    const pista = document.getElementById('carrusel');
    const anterior = document.querySelector('.carrusel-prev');
    const siguiente = document.querySelector('.carrusel-next');
    const actualizar = () => {
        const maximo = pista.scrollWidth - pista.clientWidth;
        anterior.hidden = pista.scrollLeft <= 1;
        siguiente.hidden = pista.scrollLeft >= maximo - 1;
    };
    const desplazar = (sentido) => pista.scrollBy({ left: sentido * pista.clientWidth * 0.8, behavior: 'smooth' });
    anterior.addEventListener('click', () => desplazar(-1));
    siguiente.addEventListener('click', () => desplazar(1));
    pista.addEventListener('scroll', actualizar, { passive: true });
    window.addEventListener('resize', actualizar);
    actualizar();
};

// Quita el preloader y muestra las partes que estaban ocultas mientras cargaban los datos
const terminarCarga = () => {
    const menu = document.getElementById('menu');
    menu.replaceChildren();
    menu.removeAttribute('aria-busy');
    document.querySelector('.cuerpo').classList.add('aparece'); // fundido de entrada del menú (CSS)
    document.querySelector('.top-bar').hidden = false;
    document.querySelector('.colophon').hidden = false;
    actualizarBarra(); // la página puede abrirse ya con scroll (recarga)
};

// Resalta en el carrusel la categoría que se está viendo (scroll-spy)
const LINEA_ACTIVA = 140; // px desde el borde superior: una sección está "activa" cuando su inicio ya pasó esta línea
let fijarResaltado = () => {}; // la define iniciarResaltado; la usa el clic de los enlaces

const iniciarResaltado = () => {
    const pista = document.getElementById('carrusel');
    const secciones = [...document.querySelectorAll('#menu .seccion')];
    const slides = new Map(secciones.map((sec) => [
        sec.id,
        pista.querySelector(`a[href="#${sec.id}"]`)?.closest('.slide-categoria'),
    ]));
    let activa = null;
    let bloqueado = false; // durante el scroll provocado por un clic no se recalcula, para no recorrer las categorías intermedias
    let temporizador = null;

    const marcar = (id) => {
        if (id === activa) return;
        slides.get(activa)?.classList.remove('activo');
        slides.get(activa)?.querySelector('a').removeAttribute('aria-current');
        activa = id;
        const slide = slides.get(id);
        if (!slide) return;
        slide.classList.add('activo');
        slide.querySelector('a').setAttribute('aria-current', 'true');
        // Centrar el slide activo en la pista (solo horizontal; scrollIntoView movería también la página)
        pista.scrollTo({ left: slide.offsetLeft - (pista.clientWidth - slide.offsetWidth) / 2, behavior: 'smooth' });
    };

    const calcular = () => {
        if (bloqueado) return;
        const alFinal = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        let id = null;
        if (alFinal) {
            id = secciones.at(-1)?.id; // la última sección puede ser demasiado corta para alcanzar la línea
        } else {
            for (const sec of secciones) {
                if (sec.getBoundingClientRect().top <= LINEA_ACTIVA) id = sec.id;
            }
        }
        marcar(id);
    };

    fijarResaltado = (id) => {
        marcar(id);
        bloqueado = true;
        const liberar = () => {
            clearTimeout(temporizador);
            window.removeEventListener('scrollend', liberar);
            bloqueado = false;
            calcular();
        };
        window.addEventListener('scrollend', liberar, { once: true });
        temporizador = setTimeout(liberar, 1500); // respaldo para navegadores sin 'scrollend'
    };

    let pendiente = false;
    window.addEventListener('scroll', () => {
        if (pendiente) return;
        pendiente = true;
        requestAnimationFrame(() => { pendiente = false; calcular(); });
    }, { passive: true });
    calcular();
};

const renderizarMenu = (datos) => {
    const carrusel = document.getElementById('carrusel');
    const menu = document.getElementById('menu');
    terminarCarga();

    // Agrupar productos por id de categoría
    const porCategoria = {};
    datos.productos.forEach((p) => {
        (porCategoria[p.categoria] ||= []).push(p);
    });

    // Avisar por consola de productos cuya categoría no existe (no se muestran)
    const ids = new Set(datos.categorias.map((c) => c.id));
    Object.keys(porCategoria)
        .filter((id) => !ids.has(id))
        .forEach((id) => {
            console.warn(`Categoría inexistente "${id}":`, porCategoria[id].map((p) => p.producto));
        });

    // Las categorías sin productos no se muestran
    datos.categorias.forEach((categoria) => {
        const productos = porCategoria[categoria.id];
        if (!productos) return;
        carrusel.append(crearSlide(categoria.id, categoria.icono, categoria.nombre));
        menu.append(crearSeccion(categoria, productos));
    });

    if (datos.menuDelDia && datos.menuDelDia.items.length) {
        carrusel.append(crearSlide('menu-del-dia', datos.menuDelDia.icono, 'Menú del día'));
        menu.append(crearMenuDelDia(datos.menuDelDia));
    }

    document.getElementById('horario').textContent = datos.horario;
    iniciarCarrusel();
    iniciarResaltado();
    document.fonts.ready.then(ajustarArcos); // la medida del texto depende de la fuente ya cargada
};

const mostrarError = () => {
    const aviso = el('p', 'error-menu', 'No se pudo cargar el menú. Intenta de nuevo en unos minutos.');
    aviso.setAttribute('role', 'alert');
    const menu = document.getElementById('menu');
    document.querySelector('.top-bar').hidden = true;
    document.querySelector('.colophon').hidden = true;
    menu.removeAttribute('aria-busy');
    menu.replaceChildren(aviso);
};

// ---- Lectura de la hoja de cálculo ----

// Parser CSV mínimo: soporta comillas, comas y saltos de línea dentro de campos, y "" como comilla escapada
const parsearCSV = (texto) => {
    const filas = [];
    let fila = [];
    let campo = '';
    let entreComillas = false;
    for (let i = 0; i < texto.length; i++) {
        const c = texto[i];
        if (entreComillas) {
            if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
            else if (c === '"') entreComillas = false;
            else campo += c;
        } else if (c === '"') entreComillas = true;
        else if (c === ',') { fila.push(campo); campo = ''; }
        else if (c === '\n' || c === '\r') {
            if (c === '\r' && texto[i + 1] === '\n') i++;
            fila.push(campo); campo = '';
            filas.push(fila); fila = [];
        } else campo += c;
    }
    if (campo || fila.length) { fila.push(campo); filas.push(fila); }
    return filas.slice(1).filter((f) => f.some((x) => x.trim() !== '')); // sin encabezado ni filas vacías
};

// Compara sin importar mayúsculas, tildes ni espacios sobrantes
const normalizar = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

// "22000", "22.000" o "$22,000" -> 22000. Devuelve null si no hay un número válido
const leerPrecio = (texto) => {
    const digitos = String(texto ?? '').replace(/\D/g, '');
    return digitos ? Number(digitos) : null;
};

const pedirCSV = async (url) => {
    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), TIEMPO_MAXIMO_HOJA);
    try {
        const respuesta = await fetch(url, { signal: control.signal });
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        return parsearCSV(await respuesta.text());
    } finally {
        clearTimeout(temporizador);
    }
};

// Filas de "Productos" -> productos válidos. Las filas con problemas se omiten y se avisa por consola
const productosDesdeHoja = (filas, categorias) => {
    const idPorNombre = new Map(categorias.map((c) => [normalizar(c.nombre), c.id]));
    const productos = [];
    filas.forEach(([categoria = '', producto = '', descripcion = '', precio = ''], i) => {
        const numeroFila = i + 2; // +1 por el encabezado, +1 porque las hojas empiezan en 1
        const id = idPorNombre.get(normalizar(categoria));
        const valor = leerPrecio(precio);
        if (!producto.trim()) return console.warn(`Hoja Productos, fila ${numeroFila}: sin nombre de producto, se omite.`);
        if (!id) return console.warn(`Hoja Productos, fila ${numeroFila} (${producto}): categoría "${categoria}" no existe, se omite.`);
        if (valor === null) return console.warn(`Hoja Productos, fila ${numeroFila} (${producto}): precio "${precio}" inválido, se omite.`);
        productos.push({ categoria: id, producto: producto.trim(), descripcion: descripcion.trim(), precio: valor });
    });
    return productos;
};

// Filas de "Config" (clave, valor) -> horario y menú del día
const configDesdeHoja = (filas) => {
    const config = { items: [], notas: [], precio: null, horario: null };
    filas.forEach(([clave = '', valor = '']) => {
        const v = valor.trim();
        if (!v) return;
        switch (normalizar(clave)) {
            case 'horario': config.horario = v; break;
            case 'menu_del_dia_item': config.items.push(v); break;
            case 'menu_del_dia_nota': config.notas.push(v); break;
            case 'menu_del_dia_precio': config.precio = leerPrecio(v); break;
            default: console.warn(`Hoja Config: clave desconocida "${clave}".`);
        }
    });
    return config;
};

// Superpone los datos de la hoja sobre menu.json. Cada pestaña falla por separado hacia el respaldo
const aplicarHoja = async (datos) => {
    const [productos, config] = await Promise.allSettled([pedirCSV(HOJA.productos), pedirCSV(HOJA.config)]);

    if (productos.status === 'fulfilled') {
        const lista = productosDesdeHoja(productos.value, datos.categorias);
        if (lista.length) datos.productos = lista;
        else console.warn('La hoja Productos no trae productos válidos; se usa menu.json.');
    } else {
        console.warn('No se pudo leer la hoja Productos; se usa menu.json.', productos.reason);
    }

    if (config.status === 'fulfilled') {
        const c = configDesdeHoja(config.value);
        if (c.horario) datos.horario = c.horario;
        // Si la hoja no trae platos, el menú del día se oculta
        datos.menuDelDia = { ...datos.menuDelDia, items: c.items, precio: c.precio, notas: c.notas };
    } else {
        console.warn('No se pudo leer la hoja Config; se usa menu.json.', config.reason);
    }
};

// Preloader: pasa rápido por todos los iconos de las categorías (una sola vuelta) y deja el último a la vista.
// Devuelve una promesa que se cumple al terminar la vuelta.
const PASO_PRELOADER = 80; // ms por icono
const iniciarPreloader = (iconos) => {
    const contenedor = document.querySelector('.cargando');
    const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!contenedor || !iconos.length || sinMovimiento) return Promise.resolve();

    const img = crearIcono(iconos[0], 50);
    const circulo = el('span', 'cargando-icono');
    circulo.append(img);

    // Primero se descargan todos (con tope de 3 s): si no, en red lenta cada cambio espera su imagen y se saltan iconos
    const descargas = iconos.map((src) => new Promise((resolver) => {
        const prueba = new Image();
        prueba.onload = prueba.onerror = resolver;
        prueba.src = src;
    }));
    const listos = Promise.race([Promise.all(descargas), new Promise((resolver) => setTimeout(resolver, 3000))]);

    return listos.then(() => new Promise((resolver) => {
        let i = 0;
        contenedor.prepend(circulo); // el icono aparece cuando están todos descargados
        const reloj = setInterval(() => {
            i += 1;
            if (i >= iconos.length) {
                clearInterval(reloj);
                resolver();
                return;
            }
            img.src = iconos[i];
        }, PASO_PRELOADER);
    }));
};

const cargarMenu = async () => {
    try {
        const respuesta = await fetch(RUTA_MENU);
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        const datos = await respuesta.json();
        const iconos = [...new Set([...datos.categorias.map((c) => c.icono), datos.menuDelDia && datos.menuDelDia.icono])]
            .filter(Boolean);
        const vuelta = iniciarPreloader(iconos); // corre mientras se lee la hoja
        await Promise.all([aplicarHoja(datos), vuelta]);
        renderizarMenu(datos);
    } catch (error) {
        console.error('Error cargando el menú:', error);
        mostrarError();
    }
};

// Scroll suave con offset de 100px. Delegación de eventos: los enlaces se generan dinámicamente
document.addEventListener('click', (e) => {
    const enlace = e.target.closest('a[href^="#"]');
    if (!enlace) return;
    const destino = document.getElementById(decodeURIComponent(enlace.hash.slice(1)));
    if (!destino) return;
    e.preventDefault();
    fijarResaltado(destino.id);
    window.scrollTo({
        top: destino.getBoundingClientRect().top + window.scrollY - 100,
        behavior: 'smooth',
    });
});

// Animación de la barra de categorías ligada al scroll: calcula --p (0 = grande, 1 = compacta)
const RANGO_BARRA = 90; // px de scroll previos a pegarse durante los que la barra se va encogiendo
let actualizarBarra = () => {}; // la define iniciarBarra; también la usa terminarCarga

const iniciarBarra = () => {
    const barra = document.querySelector('.top-bar');
    const centinela = document.getElementById('centinela');
    let anterior = -1;
    let pendiente = false;
    actualizarBarra = () => {
        pendiente = false;
        // distancia del inicio de la barra al borde superior de la pantalla (0 = justo al pegarse)
        const distancia = centinela.getBoundingClientRect().top;
        const p = Math.min(1, Math.max(0, (RANGO_BARRA - distancia) / RANGO_BARRA));
        if (p === anterior) return;
        anterior = p;
        barra.style.setProperty('--p', p.toFixed(3));
    };
    const programar = () => {
        if (pendiente) return;
        pendiente = true;
        requestAnimationFrame(actualizarBarra);
    };
    window.addEventListener('scroll', programar, { passive: true });
    window.addEventListener('resize', programar);
    window.addEventListener('load', programar);
    actualizarBarra();
};

document.addEventListener('DOMContentLoaded', () => {
    iniciarBarra();
    cargarMenu();
});
