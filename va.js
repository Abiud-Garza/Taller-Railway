// ─── HELPERS ───────────────────────────────────────────────
const $ = id => document.getElementById(id);

function getRol() { return localStorage.getItem('rol'); }

// Normaliza claves a minúsculas
function norm(data) {
  if (Array.isArray(data)) return data.map(norm);
  if (data && typeof data === 'object') {
    return Object.fromEntries(
      Object.entries(data).map(([k, v]) => [k.toLowerCase(), norm(v)])
    );
  }
  return data;
}

function isRunningFromFileProtocol() {
  return window.location.protocol === 'file:';
}

function showServerError() {
  alert(
    "Este proyecto debe abrirse desde un servidor web local, no desde el explorador de archivos.\n" +
    "Usa XAMPP/WAMP/MAMP o ejecuta `php -S localhost:8000` en la carpeta del proyecto y abre:\n" +
    "http://localhost:8000/index.html"
  );
}

// 🔥 FUNCIÓN API CORREGIDA (DEBUG REAL)
async function api(url, method = 'GET', body = null) {
  try {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };

    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(url, opts);

    const text = await res.text();

    console.log("RESPUESTA CRUDA:", text);

    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      alert("⚠️ El servidor respondió mal (no es JSON)");
      console.error("Respuesta inválida:", text);
      return {};
    }

    return norm(data);

  } catch (err) {
    console.error("ERROR REAL:", err);
    alert("Error de conexión");
    return {};
  }
}

// ─── MODAL ────────────────────────────────────────────────
function mostrarModal(html) {
  $('modal-body').innerHTML = html;
  $('modal').style.display = 'flex';
}

function cerrarModal() {
  $('modal').style.display = 'none';
}

function badge(estatus) {
  return `<span class="badge badge-${estatus}">${estatus}</span>`;
}

function esc(s) { return String(s ?? '').replace(/'/g, "\\'"); }

function setRuta(text) {
  $('ruta').textContent = text;
}

// ─── LOGIN ───────────────────────────────────────────────
async function login() {
  if (isRunningFromFileProtocol()) {
    showServerError();
    return;
  }

  $('login-error').style.display = 'none';
  const usuario  = $('usuario').value.trim();
  const password = $('password').value;

  const data = await api('auth.php', 'POST', { usuario, password });

  if (data.success) {
    localStorage.setItem('rol', data.rol);
    $('login').style.display = 'none';
    $('sistema').style.display = 'block';
    $('rol-label').textContent = '(' + data.rol + ')';
    cargarClientes();
  } else {
    $('login-error').style.display = 'block';
  }
}

$('password').addEventListener('keydown', e => {
  if (e.key === 'Enter') login();
});

function logout() { location.reload(); }

// ─── CLIENTES ─────────────────────────────────────────────
async function cargarClientes() {
  setRuta('Clientes');
  const lista = await api('clientes.php');

  let html = '<h3>Clientes</h3>';
  html += '<button onclick="modalNuevoCliente()">+ Nuevo cliente</button>';

  html += '<table><tr><th>ID</th><th>Nombre</th><th>Acciones</th></tr>';

  lista.forEach(c => {
    html += `<tr>
      <td>${c.id_cliente}</td>
      <td>${c.nombre}</td>
      <td>
        <button onclick="verCliente(${c.id_cliente},'${esc(c.nombre)}')">Ver</button>
      </td>
    </tr>`;
  });

  html += '</table>';
  $('contenido').innerHTML = html;
}

// ─── VER CLIENTE ──────────────────────────────────────────
async function verCliente(idCliente, nombre) {
  setRuta('Clientes > ' + nombre);
  const [vehiculos, ordenes] = await Promise.all([
    api('vehiculos.php'),
    api('ordenes.php')
  ]);

  const misVeh = vehiculos.filter(v => v.id_cliente == idCliente);
  const misOrd = ordenes.filter(o => o.id_cliente == idCliente);

  let html = `<h3>${nombre}</h3>`;

  html += '<h4>Vehículos</h4>';
  html += `<button onclick="modalNuevoVehiculo(${idCliente})">+ Vehículo</button>`;

  html += '<table><tr><th>Placas</th><th>Marca</th><th></th></tr>';

  misVeh.forEach(v => {
    html += `<tr>
      <td>${v.placas}</td>
      <td>${v.marca}</td>
      <td>
        <button onclick="modalNuevaOrdenVehiculo(${idCliente},${v.id_vehiculo})">+ Orden</button>
      </td>
    </tr>`;
  });

  html += '</table>';

  html += '<h4>Órdenes</h4>';
  html += '<table><tr><th>ID</th><th>Fecha</th><th></th></tr>';

  misOrd.forEach(o => {
    html += `<tr>
      <td>#${o.id_orden}</td>
      <td>${o.fecha}</td>
      <td>
        <button onclick="verOrden(${o.id_orden},${idCliente},'${esc(nombre)}')">Ver</button>
      </td>
    </tr>`;
  });

  html += '</table>';

  $('contenido').innerHTML = html;
}

async function cargarOrdenes() {
  setRuta('Órdenes');
  const ordenes = await api('ordenes.php');
  if (!Array.isArray(ordenes)) {
    $('contenido').innerHTML = '<p>No se pudieron cargar las órdenes.</p>';
    return;
  }

  let html = '<h3>Órdenes</h3>';
  html += '<table><tr><th>ID</th><th>Fecha</th><th>Cliente</th><th>Vehículo</th><th>Estatus</th><th>Total</th></tr>';

  ordenes.forEach(o => {
    html += `<tr>
      <td>#${o.id_orden}</td>
      <td>${o.fecha}</td>
      <td>${o.id_cliente || ''}</td>
      <td>${o.id_vehiculo || ''}</td>
      <td>${badge(o.estatus || 'pendiente')}</td>
      <td>$${o.total || 0}</td>
    </tr>`;
  });

  html += '</table>';
  $('contenido').innerHTML = html;
}

async function cargarPagos() {
  setRuta('Pagos');
  const pagos = await api('pagos.php');
  if (!Array.isArray(pagos)) {
    $('contenido').innerHTML = '<p>No se pudieron cargar los pagos.</p>';
    return;
  }

  let html = '<h3>Pagos</h3>';
  html += '<table><tr><th>ID</th><th>Monto</th><th>Fecha</th><th>Orden</th><th>Método</th></tr>';

  pagos.forEach(p => {
    html += `<tr>
      <td>#${p.id_pago}</td>
      <td>$${p.monto}</td>
      <td>${p.fecha}</td>
      <td>${p.id_orden || ''}</td>
      <td>${p.metodo || ''}</td>
    </tr>`;
  });

  html += '</table>';
  $('contenido').innerHTML = html;
}

// ─── VER ORDEN ────────────────────────────────────────────
async function verOrden(idOrden, idCliente = null, nombreCliente = null) {
  console.log("verOrden called with:", {idOrden, idCliente, nombreCliente});
  
  let catalogo = await api('catalogo_servicios.php');
  console.log("Catálogo recibido:", catalogo);

  // Validar que sea un array
  if (!Array.isArray(catalogo)) {
    console.warn("Catálogo no es un array, intentando nuevamente...", catalogo);
    catalogo = await api('catalogo_servicios.php');
  }

  let html = `<h3>Seleccionar Servicios para Orden #${idOrden}</h3>`;

  html += '<table border="1" style="width: 100%; border-collapse: collapse;"><tr><th>Descripción</th><th>Costo</th><th>Acción</th></tr>';

  if (Array.isArray(catalogo) && catalogo.length > 0) {
    catalogo.forEach(s => {
      const id = s.id_servicio || s.idservicio || '';
      const desc = s.descripcion || 'Sin descripción';
      const costo = s.costo || '0.00';
      
      html += `<tr>
        <td>${desc}</td>
        <td>$${costo}</td>
        <td>
          <button onclick="agregarServicioOrden(${idOrden}, ${id}, '${esc(desc)}', ${costo})">✓ Agregar</button>
        </td>
      </tr>`;
    });
  } else {
    html += `<tr><td colspan="3" style="text-align:center; color: red; padding: 10px;"><strong>⚠️ No hay servicios disponibles</strong><br>Verifica que la Base de Datos esté conectada y tenga servicios registrados.<br><button onclick="verOrden(${idOrden}, ${idCliente}, '${esc(nombreCliente)}')">↻ Reintentar</button></td></tr>`;
  }

  html += '</table>';

  html += `<div style="margin-top: 20px;">
    <button onclick="verDetalleOrden(${idOrden}, ${idCliente}, '${esc(nombreCliente)}')">📋 Ver Detalle de Orden</button>
    ${idCliente ? `<button onclick="verCliente(${idCliente}, '${esc(nombreCliente)}')">⬅ Volver al Cliente</button>` : ''}
  </div>`;

  $('contenido').innerHTML = html;
}

async function verDetalleOrden(idOrden, idCliente, nombreCliente) {
  const [ordenes, servicios, pagos] = await Promise.all([
    api('ordenes.php'),
    api('servicios.php'),
    api('pagos.php')
  ]);

  const orden = ordenes.find(o => o.id_orden == idOrden);

  if (!orden) {
    alert("No se encontró la orden");
    return;
  }

  const servs = servicios.filter(s => s.id_orden == idOrden);
  const pags  = pagos.filter(p => p.id_orden == idOrden);

  let html = `<h3>Orden #${idOrden} - Detalles</h3>`;

  html += `<div style="margin-bottom: 20px;">
    <button onclick="verOrden(${idOrden}, ${idCliente}, '${esc(nombreCliente)}')">+ Agregar más servicios</button>
  </div>`;

  html += '<h4>Servicios agregados</h4>';
  html += '<table><tr><th>Descripción</th><th>Costo</th></tr>';

  if (servs.length > 0) {
    let total = 0;
    servs.forEach(s => {
      total += parseFloat(s.costo);
      html += `<tr><td>${s.descripcion}</td><td>$${parseFloat(s.costo).toFixed(2)}</td></tr>`;
    });
    html += `<tr><td><strong>TOTAL</strong></td><td><strong>$${total.toFixed(2)}</strong></td></tr>`;
  } else {
    html += `<tr><td colspan="2">Sin servicios aún</td></tr>`;
  }

  html += '</table>';

  html += '<h4>Pagos</h4>';
  html += '<table><tr><th>Monto</th><th>Método</th></tr>';

  if (pags.length > 0) {
    pags.forEach(p => {
      html += `<tr><td>$${p.monto}</td><td>${p.metodo}</td></tr>`;
    });
  } else {
    html += `<tr><td colspan="2">Sin pagos registrados</td></tr>`;
  }

  html += '</table>';

  $('contenido').innerHTML = html;
}

// ─── MODALES ─────────────────────────────────────────────
function modalNuevoCliente() {
  mostrarModal(`
    <h3>Nuevo cliente</h3>
    <input id="m-nombre" placeholder="Nombre">
    <input id="m-telefono" placeholder="Teléfono">
    <button onclick="guardarCliente()">Guardar</button>
  `);
}

async function guardarCliente() {
  await api('clientes.php', 'POST', {
    nombre: $('m-nombre').value,
    telefono: $('m-telefono').value
  });
  cerrarModal();
  cargarClientes();
}

function modalNuevoVehiculo(idCliente) {
  mostrarModal(`
    <h3>Nuevo vehículo</h3>
    <input id="m-placas" placeholder="Placas">
    <input id="m-marca" placeholder="Marca">
    <button onclick="guardarVehiculo(${idCliente})">Guardar</button>
  `);
}

async function guardarVehiculo(idCliente) {
  await api('vehiculos.php', 'POST', {
    placas: $('m-placas').value,
    marca: $('m-marca').value,
    cliente: idCliente
  });
  cerrarModal();
  cargarClientes();
}

function modalNuevaOrdenVehiculo(idCliente, idVehiculo) {
  mostrarModal(`
    <h3>Nueva orden</h3>
    <button onclick="guardarOrden(${idCliente},${idVehiculo})">Crear</button>
  `);
}

async function guardarOrden(idCliente, idVehiculo) {
  await api('ordenes.php', 'POST', {
    cliente: idCliente,
    vehiculo: idVehiculo,
    fecha: new Date().toISOString().split('T')[0]
  });
  cerrarModal();
  cargarClientes();
}

function modalAgregarServicio(idOrden) {
  mostrarModal(`
    <h3>Agregar servicio</h3>
    <input id="m-desc" placeholder="Descripción">
    <input id="m-costo" type="number" placeholder="Costo">
    <button onclick="guardarServicio(${idOrden})">Guardar</button>
  `);
}

async function agregarServicioOrden(idOrden, idServicio, descripcion, costo) {
  try {
    const resultado = await api('servicios.php', 'POST', {
      orden: idOrden,
      descripcion: descripcion,
      costo: costo
    });

    if (resultado.ok) {
      alert("Servicio agregado ✓");
      // Mostrar los detalles con el servicio ya agregado
      verDetalleOrden(idOrden, null, null);
    } else {
      alert("Error al agregar servicio: " + (resultado.error || "Desconocido"));
    }
  } catch (err) {
    console.error("Error al agregar servicio:", err);
    alert("Error de conexión");
  }
}