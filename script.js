// =============================================
//  TALLER AUTOMOTRIZ — FACTURACIÓN
//  script.js
//
//  API usada: NHTSA vPIC (gratuita, sin API key)
//  https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues/{VIN}?format=json
//
//  Catálogos SAT usados (CFDI 4.0):
//  - Clave de producto/servicio (product_key)
//  - Clave de unidad (unit_key)
//  - Forma de pago, uso de CFDI, método de pago
// =============================================

// ------------------------------------------------------------------
// CATÁLOGO DE SERVICIOS Y REFACCIONES DEL TALLER
// Cada item incluye su clave SAT real para el CFDI 4.0
// ------------------------------------------------------------------
const SERVICIOS = [
  {
    id: 1,
    nombre:  "Servicio de afinación de motor",
    clave:   "81141601",   // Mantenimiento y reparación de vehículos de motor
    unidad:  "E48",        // Servicio
    precio:  850.00,
    tipo:    "Servicio"
  },
  {
    id: 2,
    nombre:  "Cambio de aceite sintético + filtro",
    clave:   "15121806",   // Aceites lubricantes para motores
    unidad:  "LTR",        // Litro
    precio:  650.00,
    tipo:    "Servicio"
  },
  {
    id: 3,
    nombre:  "Diagnóstico eléctrico del vehículo",
    clave:   "81141600",   // Servicios de diagnóstico automotriz
    unidad:  "E48",        // Servicio
    precio:  400.00,
    tipo:    "Servicio"
  },
  {
    id: 4,
    nombre:  "Bujía (por pieza)",
    clave:   "25172200",   // Partes y accesorios de vehículos de motor
    unidad:  "H87",        // Pieza
    precio:  120.00,
    tipo:    "Refacción"
  },
  {
    id: 5,
    nombre:  "Balatas delanteras (par)",
    clave:   "25172300",   // Sistemas de frenos para vehículos
    unidad:  "H87",        // Pieza
    precio:  980.00,
    tipo:    "Refacción"
  },
  {
    id: 6,
    nombre:  "Filtro de aire",
    clave:   "25172200",   // Partes y accesorios de vehículos de motor
    unidad:  "H87",        // Pieza
    precio:  320.00,
    tipo:    "Refacción"
  },
  {
    id: 7,
    nombre:  "Mano de obra — reparación general",
    clave:   "81141601",   // Mantenimiento y reparación de vehículos de motor
    unidad:  "E48",        // Servicio
    precio:  500.00,
    tipo:    "Mano de obra"
  },
  {
    id: 8,
    nombre:  "Revisión de frenos y suspensión",
    clave:   "81141601",   // Mantenimiento y reparación de vehículos de motor
    unidad:  "E48",        // Servicio
    precio:  300.00,
    tipo:    "Servicio"
  }
];

// ------------------------------------------------------------------
// ESTADO GLOBAL
// ------------------------------------------------------------------
let seleccionados   = new Set();  // IDs de servicios seleccionados
let vehiculoActual  = null;       // Datos del vehículo retornados por la API
let folioNum        = 1;          // Contador de folios

// ------------------------------------------------------------------
// FUNCIÓN: poner VIN de ejemplo en el input
// ------------------------------------------------------------------
function setVin(vin) {
  document.getElementById('vinInput').value = vin;
}

// ------------------------------------------------------------------
// FUNCIÓN: consultar la API del NHTSA con el VIN ingresado
// URL: https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues/{VIN}?format=json
// ------------------------------------------------------------------
async function buscarVehiculo() {
  const vin = document.getElementById('vinInput').value.trim().toUpperCase();

  // Validación básica
  if (vin.length < 10) {
    mostrarError("Por favor ingresa un VIN válido (mínimo 10 caracteres).");
    return;
  }

  // Preparar UI: mostrar loading, ocultar secciones previas
  document.getElementById('btnBuscar').disabled = true;
  document.getElementById('loadingMsg').classList.add('visible');
  document.getElementById('errorMsg').classList.remove('visible');
  document.getElementById('vehicleCard').classList.remove('visible');
  document.getElementById('serviciosSection').classList.remove('visible');
  document.getElementById('facturaSection').classList.remove('visible');
  seleccionados.clear();

  try {
    // ──────────────────────────────────────────────────────────────
    // LLAMADA A LA API DEL NHTSA
    // Endpoint gratuito, sin API Key, retorna JSON
    // ──────────────────────────────────────────────────────────────
    const url = `https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues/${vin}?format=json`;
    const response = await fetch(url);
    const data     = await response.json();
    const car      = data.Results[0];

    // Si no regresa marca, el VIN no es válido
    if (!car.Make || car.Make.trim() === '') {
      mostrarError("No se encontró información para este VIN. Prueba con los ejemplos.");
      return;
    }

    // Guardar datos del vehículo
    vehiculoActual = car;

    // Mostrar datos en la tarjeta del vehículo
    document.getElementById('vMarca').textContent  = car.Make  || '—';
    document.getElementById('vModelo').textContent = car.Model || '—';
    document.getElementById('vAnio').textContent   = car.ModelYear || '—';
    document.getElementById('vTipo').textContent   = car.BodyClass
      ? car.BodyClass.split('/')[0].trim()
      : '—';
    document.getElementById('vMotor').textContent  = car.DisplacementL
      ? car.DisplacementL + 'L'
      : (car.EngineCylinders ? car.EngineCylinders + ' cil.' : '—');
    document.getElementById('vVin').textContent    = vin;

    // Mostrar secciones
    document.getElementById('vehicleCard').classList.add('visible');
    renderServicios();
    document.getElementById('serviciosSection').classList.add('visible');

  } catch (error) {
    console.error("Error al consultar API:", error);
    mostrarError("Error al consultar la API del NHTSA. Verifica tu conexión.");
  } finally {
    document.getElementById('loadingMsg').classList.remove('visible');
    document.getElementById('btnBuscar').disabled = false;
  }
}

// ------------------------------------------------------------------
// FUNCIÓN: mostrar mensaje de error
// ------------------------------------------------------------------
function mostrarError(mensaje) {
  const el = document.getElementById('errorMsg');
  el.textContent = mensaje;
  el.classList.add('visible');
  document.getElementById('loadingMsg').classList.remove('visible');
  document.getElementById('btnBuscar').disabled = false;
}

// ------------------------------------------------------------------
// FUNCIÓN: renderizar la lista de servicios con checkboxes
// ------------------------------------------------------------------
function renderServicios() {
  const lista = document.getElementById('serviciosLista');

  lista.innerHTML = SERVICIOS.map(s => `
    <div class="servicio-item ${seleccionados.has(s.id) ? 'selected' : ''}"
         onclick="toggleServicio(${s.id})">
      <div class="servicio-check">
        ${seleccionados.has(s.id) ? '✓' : ''}
      </div>
      <div class="servicio-info">
        <div class="servicio-nombre">${s.nombre}</div>
        <div class="servicio-clave">
          Clave SAT: ${s.clave} &nbsp;·&nbsp; Unidad: ${s.unidad} &nbsp;·&nbsp; ${s.tipo}
        </div>
      </div>
      <div class="servicio-precio">$${s.precio.toFixed(2)}</div>
    </div>
  `).join('');
}

// ------------------------------------------------------------------
// FUNCIÓN: seleccionar / deseleccionar un servicio
// ------------------------------------------------------------------
function toggleServicio(id) {
  if (seleccionados.has(id)) {
    seleccionados.delete(id);
  } else {
    seleccionados.add(id);
  }
  renderServicios();
}

// ------------------------------------------------------------------
// FUNCIÓN: generar la factura con los servicios seleccionados
// ------------------------------------------------------------------
function generarFactura() {
  if (seleccionados.size === 0) {
    alert("Selecciona al menos un servicio o refacción para continuar.");
    return;
  }

  // Filtrar solo los servicios seleccionados
  const items = SERVICIOS.filter(s => seleccionados.has(s.id));

  // Calcular importes (CFDI 4.0: precios SIN IVA incluido)
  const subtotal = items.reduce((acc, s) => acc + s.precio, 0);
  const iva      = subtotal * 0.16;   // Tasa IVA: 16%
  const total    = subtotal + iva;

  // Generar folio correlativo
  const folio = `TLR-${String(folioNum++).padStart(4, '0')}`;

  // Fecha actual en formato legible
  const fecha = new Date().toLocaleDateString('es-MX', {
    year:  'numeric',
    month: 'long',
    day:   'numeric'
  });

  // -- Llenar encabezado de la factura --
  document.getElementById('facturaFolio').textContent    = folio;
  document.getElementById('facturaFecha').textContent    = fecha;
  document.getElementById('facturaVehiculo').textContent =
    `${vehiculoActual.Make} ${vehiculoActual.Model} ${vehiculoActual.ModelYear}`;

  // -- Llenar tabla de conceptos --
  document.getElementById('facturaItems').innerHTML = items.map(s => {
    const ivaItem   = s.precio * 0.16;
    const totalItem = s.precio + ivaItem;
    return `
      <tr>
        <td class="td-mono td-clave">${s.clave}</td>
        <td>${s.nombre}</td>
        <td class="td-mono">1</td>
        <td class="td-mono">${s.unidad}</td>
        <td class="td-right td-mono">$${s.precio.toFixed(2)}</td>
        <td class="td-right td-mono">$${ivaItem.toFixed(2)}</td>
        <td class="td-right td-mono td-total">$${totalItem.toFixed(2)}</td>
      </tr>
    `;
  }).join('');

  // -- Llenar totales --
  document.getElementById('tSubtotal').textContent = `$${subtotal.toFixed(2)}`;
  document.getElementById('tIva').textContent      = `$${iva.toFixed(2)}`;
  document.getElementById('tTotal').textContent    = `$${total.toFixed(2)}`;

  // -- Mostrar factura, ocultar servicios --
  document.getElementById('serviciosSection').classList.remove('visible');
  document.getElementById('facturaSection').classList.add('visible');
  document.getElementById('facturaSection').scrollIntoView({ behavior: 'smooth' });
}

// ------------------------------------------------------------------
// FUNCIÓN: volver a seleccionar servicios para una nueva factura
// ------------------------------------------------------------------
function nuevaFactura() {
  seleccionados.clear();
  document.getElementById('facturaSection').classList.remove('visible');
  renderServicios();
  document.getElementById('serviciosSection').classList.add('visible');
  document.getElementById('serviciosSection').scrollIntoView({ behavior: 'smooth' });
}
