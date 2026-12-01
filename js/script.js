// ===================== CONFIGURACIÓN =====================
// URL que te da Apps Script al implementar la aplicación web (termina en /exec).
// Esta URL puede ser pública: sin la clave de acceso nadie puede guardar datos.
const URL_SCRIPT = 'https://script.google.com/macros/s/AKfycbxL7wQ4nZ9rpWf1Msx8xX9SY5j32ykRjP-_0XLwfN2pVP2vz8NkIVaPvk9pD_Kc1v6I/exec';

// Secciones del reporte. "campos" define las columnas de cada fila;
// el campo con tipo "number" y k "cantidad" se suma en el total.
const SECCIONES = [
  { id: 'baches', titulo: 'BACHES DOSIFICADOS', totalLabel: 'TOTAL BACHES DOSIFICADOS', unidad: 'lote',
    campos: [ { k: 'lote', label: 'Lote' },
              { k: 'producto', label: 'Producto' },
              { k: 'cantidad', label: 'Baches', tipo: 'number' } ] },
  { id: 'bultos', titulo: 'BULTOS PECUARIOS EMPAVADOS', totalLabel: 'TOTAL BULTOS EMPACADOS', unidad: 'lote',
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

const $ = (id) => document.getElementById(id);
const f = $('f');
let idPendiente = null;   // evita duplicados si hay que reenviar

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

function reiniciar() {
  f.reset();
  SECCIONES.forEach((sec) => {
    if (!sec.texto) { sec.filasEl.replaceChildren(); agregarFila(sec); }
  });
  $('fecha').value = hoy();
  $('clave').value = claveGuardada();
}

function recolectar() {
  const d = {
    id: idPendiente,
    clave: $('clave').value,
    fecha: $('fecha').value,
    turno: $('turno').value,
    supervisor: $('supervisor').value.trim(),
    observacion: $('observacion').value.trim(),
    tiempo: $('tiempo').value,
  };
  SECCIONES.forEach((sec) => {
    d[sec.id] = sec.texto ? $(sec.id).value.trim() : filasDe(sec);
  });
  return d;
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
  mostrar('Enviando…');
  try {
    // Sin cabecera Content-Type personalizada: así el navegador no hace preflight CORS.
    const r = await fetch(URL_SCRIPT, { method: 'POST', body: JSON.stringify(datos) });
    const j = await r.json();
    if (j.ok) {
      try { localStorage.setItem('clave_reporte', datos.clave); } catch (e) { /* ignorar */ }
      idPendiente = null;
      reiniciar();
      mostrar('✅ Reporte enviado');
    } else {
      mostrar('⚠️ ' + (j.error || 'No se pudo guardar'), true);
    }
  } catch (err) {
    mostrar('⚠️ No se pudo confirmar el envío. Pulsa "Enviar" de nuevo: no se duplicará.', true);
  } finally {
    boton.disabled = false;
  }
});

construir();
$('fecha').value = hoy();
$('clave').value = claveGuardada();
