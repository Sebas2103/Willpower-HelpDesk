const idUsuarioCoordinador = localStorage.getItem("id_usuario");
const nombreUsuarioCoordinador = localStorage.getItem("usuario");

document.addEventListener("DOMContentLoaded", () => {
  const nombre = document.getElementById("nombre-usuario");
  if (nombre) nombre.textContent = nombreUsuarioCoordinador || "Coordinador";

  document.getElementById("btn-actualizar-dashboard")?.addEventListener("click", cargarDashboard);
  document.addEventListener("coordinador:actualizar", cargarDashboard);

  if (!idUsuarioCoordinador) {
    window.location.href = "../HTML/index.html";
    return;
  }

  cargarDashboard();
});

function claveNormalizada(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("es")
    .replace(/[\s_]+/g, "-");
}

function ticketResuelto(ticket) {
  const estado = claveNormalizada(ticket.nombre_estado);
  return estado.includes("resuelt") || estado.includes("cerrad");
}

function ticketAbierto(ticket) {
  return !ticketResuelto(ticket);
}

function fechaLegible(fecha) {
  const partes = String(fecha || "").match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]} ${partes[4]}:${partes[5]}` : (fecha || "Sin fecha");
}

/** Devuelve true si la fecha tiene menos de 24 horas */
function esTicketNuevo(fechaStr) {
  if (!fechaStr) return false;
  return (Date.now() - new Date(fechaStr).getTime()) < 24 * 60 * 60 * 1000;
}

async function cargarDashboard() {
  const mensaje = document.getElementById("mensaje-dashboard");
  mensaje.classList.remove("mensaje-dashboard--error");
  mensaje.textContent = "Actualizando métricas...";

  try {
    const url = `../PHP/Clases/coordinador_tickets.php?id_usuario=${encodeURIComponent(idUsuarioCoordinador)}`;
    const respuesta = await fetch(url, { cache: "no-store" });
    const tickets = await respuesta.json();
    if (!respuesta.ok) throw new Error(tickets.mensaje || `No fue posible consultar los tickets (${respuesta.status}).`);
    if (!Array.isArray(tickets)) throw new Error("La respuesta de tickets no tiene el formato esperado.");

    renderizarResumen(tickets);
    renderizarDistribucion("distribucion-estados", tickets, "nombre_estado");
    renderizarDistribucion("distribucion-categorias", tickets, "nombre_categoria");
    renderizarCargaAgentes(tickets);
    renderizarTicketsRecientes(tickets);
    document.dispatchEvent(new CustomEvent("coordinador:tickets", { detail: tickets }));

    mensaje.textContent = `${tickets.length} tickets cargados. SLA y tiempo de resolución requieren datos que aún no registra el sistema.`;
  } catch (error) {
    mensaje.classList.add("mensaje-dashboard--error");
    mensaje.textContent = error.message || "No se pudo cargar el dashboard.";
  }
}

function renderizarResumen(tickets) {
  const resueltos = tickets.filter(ticketResuelto).length;
  const abiertos = tickets.filter(ticketAbierto).length;
  const sinAsignar = tickets.filter((ticket) => !ticket.agente_nombre).length;

  document.getElementById("kpi-total").textContent = String(tickets.length);
  document.getElementById("kpi-abiertos").textContent = String(abiertos);
  document.getElementById("kpi-resueltos").textContent = String(resueltos);
  document.getElementById("kpi-sin-asignar").textContent = String(sinAsignar);
}

function renderizarDistribucion(contenedorId, tickets, campo) {
  const contenedor = document.getElementById(contenedorId);
  const conteos = new Map();

  tickets.forEach((ticket) => {
    const etiqueta = ticket[campo] || (campo === "nombre_estado" ? "Sin estado" : "Sin categoría");
    conteos.set(etiqueta, (conteos.get(etiqueta) || 0) + 1);
  });

  const valores = [...conteos.entries()].sort((a, b) => b[1] - a[1]);
  contenedor.replaceChildren();

  if (!valores.length) {
    contenedor.appendChild(crearMensajeVacio("No hay tickets para mostrar."));
    return;
  }

  const maximo = Math.max(...valores.map(([, cantidad]) => cantidad));
  valores.forEach(([etiqueta, cantidad]) => {
    const fila = document.createElement("li");
    fila.className = "barra-metrica";

    const nombre = document.createElement("span");
    nombre.className = "barra-metrica__etiqueta";
    nombre.textContent = etiqueta;

    const pista = document.createElement("span");
    pista.className = "barra-metrica__pista";
    pista.setAttribute("aria-hidden", "true");

    const relleno = document.createElement("span");
    relleno.className = "barra-metrica__relleno";
    relleno.style.width = `${Math.max(4, (cantidad / maximo) * 100)}%`;
    pista.appendChild(relleno);

    const valor = document.createElement("span");
    valor.className = "barra-metrica__valor";
    valor.textContent = String(cantidad);

    fila.append(nombre, pista, valor);
    contenedor.appendChild(fila);
  });
}

function renderizarCargaAgentes(tickets) {
  const contenedor = document.getElementById("lista-carga-agentes");
  const agentes = new Map();

  tickets.forEach((ticket) => {
    if (!ticket.agente_nombre) return;
    const nombre = ticket.agente_nombre;
    const carga = agentes.get(nombre) || { abiertos: 0, resueltos: 0 };
    carga[ticketResuelto(ticket) ? "resueltos" : "abiertos"] += 1;
    agentes.set(nombre, carga);
  });

  const filas = [...agentes.entries()].sort((a, b) => (b[1].abiertos + b[1].resueltos) - (a[1].abiertos + a[1].resueltos));
  contenedor.replaceChildren();

  if (!filas.length) {
    contenedor.appendChild(crearMensajeVacio("Todavía no hay tickets asignados a agentes."));
    return;
  }

  const maximo = Math.max(1, ...filas.flatMap(([, carga]) => [carga.abiertos, carga.resueltos]));
  filas.forEach(([nombre, carga]) => {
    const item = document.createElement("li");
    item.className = "carga-agente";

    const titulo = document.createElement("strong");
    titulo.className = "carga-agente__nombre";
    titulo.textContent = nombre;
    item.appendChild(titulo);

    item.append(
      crearLineaCarga("Abiertos", carga.abiertos, maximo, false),
      crearLineaCarga("Resueltos", carga.resueltos, maximo, true),
    );
    contenedor.appendChild(item);
  });
}

function crearLineaCarga(etiqueta, cantidad, maximo, resuelto) {
  const linea = document.createElement("div");
  linea.className = "carga-agente__linea";

  const nombre = document.createElement("span");
  nombre.textContent = etiqueta;

  const pista = document.createElement("span");
  pista.className = "carga-agente__pista";
  pista.setAttribute("aria-hidden", "true");

  const relleno = document.createElement("span");
  relleno.className = `carga-agente__relleno${resuelto ? " carga-agente__relleno--resuelto" : ""}`;
  relleno.style.width = `${cantidad ? Math.max(4, (cantidad / maximo) * 100) : 0}%`;
  pista.appendChild(relleno);

  const valor = document.createElement("span");
  valor.className = "carga-agente__valor";
  valor.textContent = String(cantidad);

  linea.append(nombre, pista, valor);
  return linea;
}

function renderizarTicketsRecientes(tickets) {
  const contenedor = document.getElementById("tickets-recientes-contenedor");

  // Ordenar: primero nuevos (< 24h), luego por id_ticket descendente, mostrar los 8 más recientes
  const recientes = [...tickets]
    .sort((a, b) => {
      const nuevoA = esTicketNuevo(a.fecha_creacion) ? 1 : 0;
      const nuevoB = esTicketNuevo(b.fecha_creacion) ? 1 : 0;
      if (nuevoB !== nuevoA) return nuevoB - nuevoA;
      return Number(b.id_ticket) - Number(a.id_ticket);
    })
    .slice(0, 8);

  contenedor.replaceChildren();
  document.getElementById("contador-tickets").textContent = `${tickets.length} ticket${tickets.length === 1 ? "" : "s"}`;

  if (!recientes.length) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 6;
    celda.className = "fila-vacia";
    celda.textContent = "No hay tickets registrados.";
    fila.appendChild(celda);
    contenedor.appendChild(fila);
    return;
  }

  recientes.forEach((ticket) => {
    const nuevo = esTicketNuevo(ticket.fecha_creacion);
    const fila = document.createElement("tr");
    if (nuevo) fila.classList.add("fila-nueva");

    // Celda N°
    const celdaNum = document.createElement("td");
    celdaNum.textContent = `#${ticket.id_ticket || "?"}`;
    fila.appendChild(celdaNum);

    // Celda Título con badge "Nuevo"
    const celdaTitulo = document.createElement("td");
    if (nuevo) {
      const badge = document.createElement("span");
      badge.className = "badge-nuevo me-1";
      badge.textContent = "Nuevo";
      celdaTitulo.appendChild(badge);
    }
    celdaTitulo.append(ticket.titulo || "Sin título");
    fila.appendChild(celdaTitulo);

    // Resto de celdas
    [
      ticket.nombre_categoria || "Sin categoría",
      ticket.nombre_estado || "Sin estado",
      ticket.agente_nombre || "Sin asignar",
      fechaLegible(ticket.fecha_creacion),
    ].forEach((valor) => {
      const celda = document.createElement("td");
      celda.textContent = valor;
      fila.appendChild(celda);
    });

    contenedor.appendChild(fila);
  });
}

function crearMensajeVacio(texto) {
  const mensaje = document.createElement("li");
  mensaje.className = "coordinador-vacio";
  mensaje.textContent = texto;
  return mensaje;
}

function cerrarsesion() {
  localStorage.clear();
  window.location.href = "../HTML/index.html";
}
