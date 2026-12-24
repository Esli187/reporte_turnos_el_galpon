// ===================== CONFIGURACIÓN =====================
// URL que te da Apps Script al implementar la aplicación web (termina en /exec).
// Esta URL puede ser pública: sin la clave de acceso nadie puede guardar datos.
const URL_SCRIPT = 'https://script.google.com/macros/s/AKfycbxL7wQ4nZ9rpWf1Msx8xX9SY5j32ykRjP-_0XLwfN2pVP2vz8NkIVaPvk9pD_Kc1v6I/exec';

// Logo que aparece en la imagen y el HTML para compartir (ruta relativa a index.html).
// Si el archivo no existe, el reporte se genera igual, sin logo.
const LOGO = 'img/logo.png';

// Texto pequeño al pie de la imagen/HTML (opcional).
const EMPRESA = '';

// Número de WhatsApp de destino (opcional), con código de país y sin "+": '573001234567'.
// Si lo llenas, aparece un botón para enviar el resumen en texto a ese número y,
// en computadores, se abre ese chat después de descargar el archivo.
const WHATSAPP_DESTINO = '';

// Secciones del reporte. "campos" define las columnas de cada fila;
// el campo con tipo "number" y k "cantidad" se suma en el total.
const SECCIONES = [
  { id: 'baches', titulo: 'BACHES DOSIFICADOS', totalLabel: 'TOTAL BACHES DOSIFICADOS', unidad: 'lote',
    campos: [ { k: 'lote', label: 'Lote' },
              { k: 'producto', label: 'Producto' },
              { k: 'cantidad', label: 'Baches', tipo: 'number' } ] },
  { id: 'bultos', titulo: 'BULTOS PECUARIOS EMPACADOS', totalLabel: 'TOTAL BULTOS EMPACADOS', unidad: 'lote',
    campos: [ { k: 'lote', label: 'Lote' },
              { k: 'producto', label: 'Producto' },
              { k: 'cantidad', label: 'Bultos', tipo: 'number' } ] },
  { id: 'bultos_enmelazados', titulo: 'BULTOS ENMELAZADOS EMPACADOS', totalLabel: 'TOTAL BULTOS EMPACADOS', unidad: 'lote',
    campos: [ { k: 'lote', label: 'Lote' },
              { k: 'producto', label: 'Producto' },
              { k: 'cantidad', label: 'Bultos', tipo: 'number' } ] },
  { id: 'bultos_mascotas', titulo: 'BULTOS MASCOTAS EMPACADOS', totalLabel: 'TOTAL BULTOS EMPACADOS', unidad: 'lote',
    campos: [ { k: 'lote', label: 'Lote' },
              { k: 'producto', label: 'Producto' },
              { k: 'cantidad', label: 'Bultos', tipo: 'number' } ] },
  { id: 'paqueteria', titulo: 'PAQUETERIA EN KILOS EMPACADOS', totalLabel: 'TOTAL PAQUETES EMPACADOS', unidad: 'lote',
    campos: [ { k: 'lote', label: 'Lote' },
              { k: 'producto', label: 'Producto' },
              { k: 'cantidad', label: 'Paquetes', tipo: 'number' } ] },

];
// =========================================================

// Nombre de la sección fija de soya (sus campos están en index.html).
const TITULO_SOYA = 'SOYA EXTRUIDA';

const $ = (id) => document.getElementById(id);
const f = $('f');
let idPendiente = null;   // evita duplicados si hay que reenviar

// La clave viene del HTML. Se lee ANTES de que el script toque el campo; si el campo es
// oculto, siempre se usa el valor del HTML (así, al cambiar la clave, nadie queda con la vieja).
const CLAVE_INICIAL = $('clave').value;
const CLAVE_OCULTA = $('clave').type === 'hidden';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  Object.assign(n, props);
  hijos.forEach((h) => n.append(h));
  return n;
};

const numero = (v) => parseFloat(String(v).replace(',', '.')) || 0;
const formato = (n) => Number(n.toFixed(2)).toLocaleString('es-CO');

function filasDe(sec) {
  return [...sec.filasEl.children]
    .map((fila) => {
      const o = {};
      fila.querySelectorAll('input').forEach((i) => { o[i.dataset.k] = i.value.trim(); });
      return o;
    })
    .filter((o) => Object.values(o).some((v) => v !== ''));
}

function recalcular(sec) {
  const suma = filasDe(sec).reduce((s, o) => s + numero(o.cantidad), 0);
  sec.totalEl.textContent = formato(suma);
}

function agregarFila(sec) {
  const fila = el('div', { className: 'fila' });
  sec.campos.forEach((c) => {
    const inp = el('input', { type: c.tipo || 'text', placeholder: c.label });
    inp.dataset.k = c.k;
    inp.setAttribute('aria-label', c.label);
    if (c.tipo === 'number') { inp.inputMode = 'decimal'; inp.step = 'any'; inp.min = '0'; }
    inp.addEventListener('input', () => recalcular(sec));
    fila.append(inp);
  });
  const quitar = el('button', { type: 'button', className: 'quitar', textContent: '✕', title: 'Quitar' });
  quitar.addEventListener('click', () => {
    if (sec.filasEl.children.length > 1) fila.remove();
    else fila.querySelectorAll('input').forEach((i) => { i.value = ''; });
    recalcular(sec);
  });
  fila.append(quitar);
  sec.filasEl.append(fila);
  recalcular(sec);
}

function construir() {
  const cont = $('secciones');
  SECCIONES.forEach((sec) => {
    cont.append(el('div', { className: 'barra', textContent: sec.titulo }));
    const caja = el('div', { className: 'card' });
    if (sec.texto) {
      caja.append(el('textarea', { id: sec.id, rows: 3, placeholder: 'Detalle (opcional)' }));
    } else {
      sec.filasEl = el('div');
      sec.totalEl = el('span', { textContent: '0' });
      const mas = el('button', { type: 'button', className: 'mas', textContent: '+ Agregar ' + sec.unidad });
      mas.addEventListener('click', () => agregarFila(sec));
      caja.append(sec.filasEl, mas,
        el('div', { className: 'total' }, el('span', { textContent: sec.totalLabel }), sec.totalEl));
      agregarFila(sec);
    }
    // Observación propia de la sección (f.reset() la limpia después de enviar)
    caja.append(el('label', { className: 'obs' }, 'Observación ',
      el('textarea', { id: 'obs_' + sec.id, rows: 2, maxLength: 1000, placeholder: 'Novedades de esta sección (opcional)' })));
    cont.append(caja);
  });
}

function hoy() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function claveGuardada() {
  try { return localStorage.getItem('clave_reporte') || ''; } catch (e) { return ''; }
}

function claveInicial() {
  return CLAVE_OCULTA ? CLAVE_INICIAL : (claveGuardada() || CLAVE_INICIAL);
}

function reiniciar() {
  f.reset();
  SECCIONES.forEach((sec) => {
    if (!sec.texto) { sec.filasEl.replaceChildren(); agregarFila(sec); }
  });
  $('fecha').value = hoy();
  $('clave').value = claveInicial();
}

function recolectar() {
  const d = {
    id: idPendiente,
    clave: $('clave').value,
    fecha: $('fecha').value,
    turno: $('turno').value,
    supervisor: $('supervisor').value.trim(),
    observaciones: { soya: $('obs_soya').value.trim() },
    horasTrabajadas: numero($('horasTrabajadas').value),
    toneladasProducidas: numero($('toneladasProducidas').value),
    tiempo: numero($('tiempo').value),
  };
  SECCIONES.forEach((sec) => {
    d[sec.id] = sec.texto ? $(sec.id).value.trim() : filasDe(sec);
    d.observaciones[sec.id] = $('obs_' + sec.id).value.trim();
  });
  return normalizarSoya(d);
}

function mostrar(texto, error) {
  const e = $('estado');
  e.textContent = texto;
  e.className = error ? 'error' : '';
}

f.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (URL_SCRIPT.startsWith('PEGAR')) {
    mostrar('Falta configurar la URL del Web App en index.html', true);
    return;
  }
  if (!idPendiente) {
    idPendiente = (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : Date.now() + '-' + Math.random().toString(16).slice(2);
  }
  const datos = recolectar();
  const boton = $('enviar');
  boton.disabled = true;
  $('compartir').hidden = true;
  mostrar('Enviando…');
  try {
    // Sin cabecera Content-Type personalizada: así el navegador no hace preflight CORS.
    const r = await fetch(URL_SCRIPT, { method: 'POST', body: JSON.stringify(datos) });
    const j = await r.json();
    if (j.ok) {
      if (!CLAVE_OCULTA) {
        try { localStorage.setItem('clave_reporte', datos.clave); } catch (e) { /* ignorar */ }
      }
      const enviado = JSON.parse(JSON.stringify(datos));   // copia para la imagen/HTML
      delete enviado.clave;
      idPendiente = null;
      reiniciar();
      mostrar('✅ Reporte enviado');
      prepararCompartir(enviado);
    } else {
      mostrar('⚠️ ' + (j.error || 'No se pudo guardar'), true);
    }
  } catch (err) {
    mostrar('⚠️ No se pudo confirmar el envío. Pulsa "Enviar" de nuevo: no se duplicará.', true);
  } finally {
    boton.disabled = false;
  }
});

// ============ COMPARTIR: imagen y HTML del reporte (con logo) ============
const ANCHO = 720;   // ancho lógico del dibujo; se exporta al doble de resolución
const COLOR = { azul: '#0f2035', verde: '#2ecc71', fondo: '#eef1f5', tarjeta: '#ffffff',
                texto: '#14212e', gris: '#6b7a90', linea: '#d5dbe3' };
const FUENTE = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

// El título de la imagen es el mismo del encabezado de la página.
const TITULO_REPORTE = ((document.querySelector('header h1') || {}).textContent || 'REPORTE TURNO').trim();

// El logo se carga al abrir la página. Si no existe, se omite sin errores.
let logoImg = null;
const logoListo = new Promise((resolver) => {
  if (!LOGO) return resolver();
  const img = new Image();
  img.onload = () => { logoImg = img; resolver(); };
  img.onerror = () => resolver();
  img.src = LOGO;
});

/** 1632 -> "1.632" ; 12.5 -> "12,5" (igual en todos los dispositivos) */
function fmt(n) {
  const p = String(Math.round(n * 100) / 100).split('.');
  return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (p[1] ? ',' + p[1] : '');
}
const suma = (filas) => filas.reduce((s, o) => s + numero(o.cantidad), 0);
const ddmmaaaa = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : String(iso));
const soloAscii = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_-]+/g, '_');
const etiquetaCantidad = (sec) => ((sec.campos.find((c) => c.k === 'cantidad') || {}).label || 'Cantidad');

function normalizarSoya(d) {
  d.horasTrabajadas = numero(d && d.horasTrabajadas);
  d.toneladasProducidas = numero(d && d.toneladasProducidas);
  return d;
}

/** Observación de una sección ('' si no se escribió nada). */
const obsDe = (d, id) => String((d.observaciones && d.observaciones[id]) || '').trim();

function rr(ctx, x, y, w, h, r) {            // rectángulo con esquinas redondeadas
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function envolver(ctx, texto, ancho) {       // parte el texto en líneas que quepan
  const salida = [];
  String(texto == null ? '' : texto).split('\n').forEach((parrafo) => {
    let actual = '';
    parrafo.split(/\s+/).filter(Boolean).forEach((palabra) => {
      while (ctx.measureText(palabra).width > ancho && palabra.length > 1) {   // palabra más ancha que la línea
        let n = palabra.length - 1;
        while (n > 1 && ctx.measureText(palabra.slice(0, n)).width > ancho) n--;
        if (actual) { salida.push(actual); actual = ''; }
        salida.push(palabra.slice(0, n));
        palabra = palabra.slice(n);
      }
      const prueba = actual ? actual + ' ' + palabra : palabra;
      if (!actual || ctx.measureText(prueba).width <= ancho) actual = prueba;
      else { salida.push(actual); actual = palabra; }
    });
    salida.push(actual);
  });
  return salida.length ? salida : [''];
}

/** Dibuja el reporte. Con dibujar=false solo mide y devuelve el alto total. */
function pintar(ctx, d, dibujar) {
  const M = 20, U = ANCHO - 2 * M, IN = 12, anchoIn = U - 2 * IN;
  const fuente = (px, peso) => { ctx.font = (peso || 'normal') + ' ' + px + 'px ' + FUENTE; };
  const rect = (x, y, w, h, r, color) => { if (dibujar) { rr(ctx, x, y, w, h, r); ctx.fillStyle = color; ctx.fill(); } };
  const texto = (t, x, y, color, alinear) => {
    if (!dibujar) return;
    ctx.fillStyle = color; ctx.textAlign = alinear || 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(t, x, y);
  };
  const raya = (x, y, w) => { if (dibujar) { ctx.fillStyle = COLOR.linea; ctx.fillRect(x, y, w, 1); } };
  let y = M;

  // --- Encabezado: logo + título (el título largo se parte en líneas) ---
  const cw = 150, cx = M + 14;
  const xTitulo = logoImg ? cx + cw + 22 : M + 24;
  fuente(28, 'bold');
  const lineasTitulo = envolver(ctx, TITULO_REPORTE, M + U - 20 - xTitulo);
  const altoEnc = Math.max(logoImg ? 108 : 78, lineasTitulo.length * 34 + 36);
  rect(M, y, U, altoEnc + 5, 16, COLOR.verde);
  rect(M, y, U, altoEnc, 16, COLOR.azul);
  if (logoImg) {
    const ch = Math.min(altoEnc - 28, 100), cy = y + (altoEnc - ch) / 2;
    rect(cx, cy, cw, ch, 10, '#ffffff');
    if (dibujar) {
      const esc = Math.min((cw - 16) / logoImg.naturalWidth, (ch - 16) / logoImg.naturalHeight);
      const lw = logoImg.naturalWidth * esc, lh = logoImg.naturalHeight * esc;
      ctx.drawImage(logoImg, cx + (cw - lw) / 2, cy + (ch - lh) / 2, lw, lh);
    }
  }
  fuente(28, 'bold');
  lineasTitulo.forEach((l, k) =>
    texto(l, xTitulo, y + altoEnc / 2 - ((lineasTitulo.length - 1) * 34) / 2 + k * 34, '#ffffff'));
  y += altoEnc + 5 + 16;

  // --- Fecha, turno, supervisor ---
  const cols = [['Fecha', ddmmaaaa(d.fecha)], ['Turno', d.turno], ['Supervisor', d.supervisor]];
  const anchoCol = (U - 24 - 24) / 3;
  fuente(24, 'bold');
  const lineasCol = cols.map((c) => envolver(ctx, c[1], anchoCol));
  const altoInfo = 16 + 22 + Math.max(...lineasCol.map((l) => l.length)) * 30 + 14;
  rect(M, y, U, altoInfo, 14, COLOR.tarjeta);
  cols.forEach((c, i) => {
    const x = M + 12 + i * (anchoCol + 12);
    fuente(16); texto(c[0], x, y + 27, COLOR.gris);
    fuente(24, 'bold');
    lineasCol[i].forEach((l, k) => texto(l, x, y + 16 + 22 + k * 30 + 15, COLOR.texto));
  });
  y += altoInfo + 14;

  const barra = (titulo) => {
    rect(M, y, U, 46, 12, COLOR.verde);
    rect(M + 6, y, U - 6, 46, 12, COLOR.azul);
    fuente(21, 'bold'); texto(titulo, M + 24, y + 23, '#ffffff');
    y += 46 + 8;
  };

  // Tarjeta con la observación de una sección; si está vacía no ocupa espacio
  const observacion = (id) => {
    const t = obsDe(d, id);
    if (!t) return;
    y -= 8;                                            // queda pegada a la tarjeta de su sección
    fuente(20);
    const lin = envolver(ctx, t, anchoIn - 8);
    const alto = 40 + lin.length * 28 + 10;
    rect(M, y, U, alto, 12, COLOR.tarjeta);
    fuente(15, 'bold'); texto('Observación', M + IN + 4, y + 22, COLOR.gris);
    fuente(20);
    lin.forEach((l, k) => texto(l, M + IN + 4, y + 40 + k * 28 + 12, COLOR.texto));
    y += alto + 16;
  };

  // --- Secciones con sus lotes ---
  const wLote = 170, wCant = 130, wProd = anchoIn - wLote - wCant - 16;
  SECCIONES.forEach((sec) => {
    barra(sec.titulo);

    if (sec.texto) {                                   // sección de texto libre (si existiera)
      fuente(20);
      const lin = d[sec.id] ? envolver(ctx, d[sec.id], anchoIn - 8) : [];
      const altoTxt = Math.max(56, lin.length * 28 + 28);
      rect(M, y, U, altoTxt, 12, COLOR.tarjeta);
      if (lin.length) lin.forEach((l, k) => texto(l, M + IN + 4, y + 28 + k * 28, COLOR.texto));
      else texto('—', M + IN + 4, y + 28, COLOR.gris);
      y += altoTxt + 16;
      observacion(sec.id);
      return;
    }

    const filas = d[sec.id] || [];
    fuente(21);
    const nLineas = filas.map((o) =>
      Math.max(envolver(ctx, o.lote, wLote).length, envolver(ctx, o.producto, wProd).length));
    const alto = filas.length ? IN + 24 + nLineas.reduce((s, n) => s + n * 26 + 16, 0) + 46 : 56;
    rect(M, y, U, alto, 12, COLOR.tarjeta);
    if (!filas.length) {
      fuente(20); texto('Sin registros', M + IN + 4, y + 28, COLOR.gris);
    } else {
      let yy = y + IN;
      fuente(15);
      texto('Lote', M + IN, yy + 12, COLOR.gris);
      texto('Producto', M + IN + wLote + 8, yy + 12, COLOR.gris);
      texto(etiquetaCantidad(sec), M + U - IN, yy + 12, COLOR.gris, 'right');
      yy += 24;
      filas.forEach((o, i) => {
        fuente(21);
        envolver(ctx, o.lote, wLote).forEach((l, k) => texto(l, M + IN, yy + 21 + k * 26, COLOR.texto));
        envolver(ctx, o.producto, wProd).forEach((l, k) => texto(l, M + IN + wLote + 8, yy + 21 + k * 26, COLOR.texto));
        texto(fmt(numero(o.cantidad)), M + U - IN, yy + 21, COLOR.texto, 'right');
        yy += nLineas[i] * 26 + 16;
        raya(M + IN, yy - 1, anchoIn);
      });
      fuente(21, 'bold');
      texto(sec.totalLabel, M + IN, yy + 23, COLOR.texto);
      texto(fmt(suma(filas)), M + U - IN, yy + 23, COLOR.texto, 'right');
    }
    y += alto + 16;
    observacion(sec.id);
  });

  // --- Soya ---
  barra(TITULO_SOYA);
  fuente(20);
  const datosSoya = [
    ['Horas trabajadas', fmt(numero(d.horasTrabajadas)) + ' h'],
    ['Toneladas producidas', fmt(numero(d.toneladasProducidas)) + ' t'],
  ];
  const altoSoya = 32 + datosSoya.length * 32;
  rect(M, y, U, altoSoya, 12, COLOR.tarjeta);
  datosSoya.forEach(([etiqueta, valor], i) => {
    fuente(18, 'bold'); texto(etiqueta, M + IN + 4, y + 24 + i * 32, COLOR.texto);
    fuente(18); texto(valor, M + U - IN, y + 24 + i * 32, COLOR.texto, 'right');
  });
  y += altoSoya + 16;
  observacion('soya');

  // --- Tiempo perdido ---
  rect(M, y, U, 64, 14, COLOR.verde);
  rect(M + 6, y, U - 6, 64, 14, COLOR.azul);
  fuente(23, 'bold'); texto('TOTAL TIEMPO PERDIDO:', M + 24, y + 32, '#ffffff');
  fuente(26, 'bold'); texto(fmt(numero(d.tiempo)) + ' min', M + U - 20, y + 32, COLOR.verde, 'right');
  y += 64 + 14;

  // --- Pie ---
  const n = new Date(), dos = (v) => String(v).padStart(2, '0');
  const ahora = dos(n.getDate()) + '/' + dos(n.getMonth() + 1) + '/' + n.getFullYear() + ' ' + dos(n.getHours()) + ':' + dos(n.getMinutes());
  fuente(14);
  texto((EMPRESA ? EMPRESA + ' · ' : '') + 'Generado el ' + ahora, ANCHO / 2, y + 8, COLOR.gris, 'center');
  return y + 30;
}

async function crearLienzo(d) {
  await logoListo;
  normalizarSoya(d);
  const alto = Math.ceil(pintar(document.createElement('canvas').getContext('2d'), d, false));
  // Reportes muy largos: se reduce la resolución para no pasar el límite del navegador
  const escala = Math.min(2, Math.sqrt(12000000 / (ANCHO * alto)));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(ANCHO * escala);
  lienzo.height = Math.round(alto * escala);
  const ctx = lienzo.getContext('2d');
  ctx.scale(lienzo.width / ANCHO, lienzo.height / alto);
  ctx.fillStyle = COLOR.fondo;
  ctx.fillRect(0, 0, ANCHO, alto);
  pintar(ctx, d, true);
  return lienzo;
}

const aBlob = (lienzo, tipo, calidad) => new Promise((ok, fallo) => {
  lienzo.toBlob((b) => (b ? ok(b) : fallo(new Error('No se pudo crear el archivo'))), tipo, calidad);
});

/** Reporte como página HTML independiente (un solo archivo, con el logo incrustado). */
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function logoDataUrl() {
  if (!logoImg) return '';
  try {
    const c = document.createElement('canvas');
    c.width = logoImg.naturalWidth; c.height = logoImg.naturalHeight;
    c.getContext('2d').drawImage(logoImg, 0, 0);
    return c.toDataURL('image/png');
  } catch (e) { return ''; }
}

function armarHtml(d) {
  const logo = logoDataUrl();
  const observacion = (id) => (obsDe(d, id)
    ? '<div class="obs"><span>Observación</span>' + esc(obsDe(d, id)).replace(/\n/g, '<br>') + '</div>' : '');
  const secciones = SECCIONES.map((sec) => {
    let cuerpo;
    if (sec.texto) {
      cuerpo = '<div class="txt">' + (d[sec.id] ? esc(d[sec.id]).replace(/\n/g, '<br>') : '—') + '</div>';
    } else {
      const filas = d[sec.id] || [];
      cuerpo = filas.length
        ? '<table><thead><tr><th>Lote</th><th>Producto</th><th class="n">' + esc(etiquetaCantidad(sec)) + '</th></tr></thead><tbody>' +
          filas.map((o) => '<tr><td>' + esc(o.lote) + '</td><td>' + esc(o.producto) + '</td><td class="n">' + esc(fmt(numero(o.cantidad))) + '</td></tr>').join('') +
          '</tbody><tfoot><tr><td colspan="2">' + esc(sec.totalLabel) + '</td><td class="n">' + esc(fmt(suma(filas))) + '</td></tr></tfoot></table>'
        : '<div class="txt vacio">Sin registros</div>';
    }
    return '<h2>' + esc(sec.titulo) + '</h2><div class="caja">' + cuerpo + observacion(sec.id) + '</div>';
  }).join('');
  const soya = '<h2>' + esc(TITULO_SOYA) + '</h2><div class="caja"><table><tbody>' +
    '<tr><td>Horas trabajadas</td><td class="n">' + esc(fmt(numero(d.horasTrabajadas))) + ' h</td></tr>' +
    '<tr><td>Toneladas producidas</td><td class="n">' + esc(fmt(numero(d.toneladasProducidas))) + ' t</td></tr></tbody></table>' + observacion('soya') + '</div>';
  const perdido = '<div class="perdido"><span>TOTAL TIEMPO PERDIDO:</span><b>' + esc(fmt(numero(d.tiempo))) + ' min</b></div>';
  return '<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(TITULO_REPORTE) + ' ' + esc(ddmmaaaa(d.fecha)) + '</title><style>' +
    'body{margin:0;background:#eef1f5;color:#14212e;font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;padding:12px}' +
    'main{max-width:720px;margin:0 auto}header{background:#0f2035;color:#fff;border-bottom:5px solid #2ecc71;border-radius:14px;padding:14px 16px;display:flex;gap:14px;align-items:center}' +
    'header img{height:56px;max-width:110px;object-fit:contain;background:#fff;border-radius:8px;padding:4px}h1{margin:0;font-size:1.15rem}' +
    '.info{background:#fff;border-radius:12px;padding:12px 16px;margin:12px 0;display:flex;gap:28px;flex-wrap:wrap}.info span{display:block;font-size:.8rem;color:#6b7a90}.info b{font-size:1.05rem}' +
    'h2{background:#0f2035;color:#fff;border-left:6px solid #2ecc71;border-radius:10px;padding:9px 14px;font-size:.95rem;margin:14px 0 8px}' +
    '.caja{background:#fff;border-radius:12px;padding:6px 12px}table{width:100%;border-collapse:collapse}th{font-size:.75rem;color:#6b7a90;text-align:left;padding:6px 4px}' +
    'td{padding:8px 4px;border-top:1px solid #d5dbe3}.n{text-align:right}tfoot td{font-weight:700}.txt{padding:8px 4px}.vacio{color:#6b7a90}' +
    '.obs{border-top:1px solid #d5dbe3;padding:8px 4px;overflow-wrap:anywhere}.obs span{display:block;font-size:.75rem;font-weight:700;color:#6b7a90}' +
    '.perdido{background:#0f2035;border-left:6px solid #2ecc71;border-radius:12px;padding:14px 18px;margin-top:14px;display:flex;justify-content:space-between;align-items:center;color:#fff}.perdido b{color:#2ecc71;font-size:1.3rem}' +
    'footer{text-align:center;color:#6b7a90;font-size:.8rem;margin-top:12px}' +
    '</style></head><body><main><header>' + (logo ? '<img src="' + logo + '" alt="Logo">' : '') + '<h1>' + esc(TITULO_REPORTE) + '</h1></header>' +
    '<div class="info"><div><span>Fecha</span><b>' + esc(ddmmaaaa(d.fecha)) + '</b></div><div><span>Turno</span><b>' + esc(d.turno) + '</b></div><div><span>Supervisor</span><b>' + esc(d.supervisor) + '</b></div></div>' +
    secciones + soya + perdido +
    '<footer>' + (EMPRESA ? esc(EMPRESA) + ' · ' : '') + 'Generado el ' + esc(new Date().toLocaleString('es-CO')) + '</footer></main></body></html>';
}

async function crearArchivos(d) {
  const base = 'Reporte_' + soloAscii(d.fecha) + '_' + soloAscii(d.turno);
  const intento = async () => {
    const lienzo = await crearLienzo(d);
    const png = await aBlob(lienzo, 'image/png');
    return {
      imagen: new File([png], base + '.png', { type: 'image/png' }),
      html: new File([armarHtml(d)], base + '.html', { type: 'text/html' }),
    };
  };
  try {
    return await intento();
  } catch (e) {
    // Si el navegador bloquea el logo (p. ej. abriendo el archivo desde el disco), se reintenta sin logo
    if (logoImg) { logoImg = null; return await intento(); }
    throw e;
  }
}

function textoResumen(d) {
  const L = ['📋 ' + TITULO_REPORTE, '📅 ' + ddmmaaaa(d.fecha) + ' · ' + d.turno, '👤 ' + d.supervisor, ''];
  // Se usa el título de cada sección (los totalLabel de los bultos son iguales entre sí)
  const observacion = (id) => { if (obsDe(d, id)) L.push('   📝 ' + obsDe(d, id)); };
  SECCIONES.forEach((sec) => {
    if (!sec.texto) L.push('• ' + sec.titulo + ': ' + fmt(suma(d[sec.id] || [])));
    observacion(sec.id);
  });
  L.push('• ' + TITULO_SOYA + ': ' + fmt(numero(d.horasTrabajadas)) + ' h · ' + fmt(numero(d.toneladasProducidas)) + ' t');
  observacion('soya');
  L.push('• Tiempo perdido: ' + fmt(numero(d.tiempo)) + ' min');
  return L.join('\n');
}

let archivos = null, resumenTexto = '';

async function prepararCompartir(d) {
  normalizarSoya(d);
  resumenTexto = textoResumen(d);
  archivos = null;
  $('compartir').hidden = false;
  $('btn-img').disabled = true;
  $('btn-html').disabled = true;
  $('btn-texto').hidden = !WHATSAPP_DESTINO;
  $('compartir-estado').textContent = 'Preparando imagen y HTML…';
  try { $('compartir').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* ignorar */ }
  try {
    archivos = await crearArchivos(d);
    $('btn-img').disabled = false;
    $('btn-html').disabled = false;
    $('compartir-estado').textContent = 'Toca una opción y elige WhatsApp en el menú del teléfono.';
  } catch (e) {
    $('compartir-estado').textContent = 'No se pudo preparar el archivo para compartir.';
  }
}

function descargar(archivo) {
  const url = URL.createObjectURL(archivo);
  const a = el('a', { href: url, download: archivo.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function abrirChat() {
  window.open('https://wa.me/' + WHATSAPP_DESTINO + '?text=' + encodeURIComponent(resumenTexto), '_blank');
}

/** Se llama directamente desde el toque del botón (los celulares lo exigen). */
async function compartirArchivo(archivo) {
  const estado = $('compartir-estado');
  try {
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      await navigator.share({ files: [archivo] });
      estado.textContent = '✅ Listo.';
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;   // la persona cerró el menú
  }
  // Respaldo (computador o navegador sin "compartir archivos"): se descarga el archivo
  descargar(archivo);
  estado.textContent = 'Se descargó ' + archivo.name + '. Adjúntalo en el chat de WhatsApp.';
  if (WHATSAPP_DESTINO) abrirChat();
}

$('btn-img').addEventListener('click', () => archivos && compartirArchivo(archivos.imagen));
$('btn-html').addEventListener('click', () => archivos && compartirArchivo(archivos.html));
$('btn-texto').addEventListener('click', abrirChat);
$('btn-cerrar').addEventListener('click', () => { $('compartir').hidden = true; });

construir();
$('fecha').value = hoy();
$('clave').value = claveInicial();
