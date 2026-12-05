const estadoAsignacion = {
  tickets: [],
  colaAsignacion: [],
  ticketSeleccionado: null,
};

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("filtro-agente")?.addEventListener("change", renderizarTodosTickets);
  document.getElementById("enlace-sin-asignar")?.addEventListener("click", () => {
    const filtro = document.getElementById("filtro-agente");
    if (filtro) {
      filtro.value = "sin-asignar";
      renderizarTodosTickets();
    }
  });

  document.getElementById("formulario-asignacion")?.addEventListener("submit", confirmarAsignacion);
  document.getElementById("cerrar-dialogo-asignacion")?.addEventListener("click", cerrarDialogoAsignacion);
  document.getElementById("cancelar-asignacion")?.addEventListener("click", cerrarDialogoAsignacion);
  document.getElementById("dialogo-asignacion")?.addEventListener("click", (evento) => {
    if (evento.target === evento.currentTarget) cerrarDialogoAsignacion();
  });

  document.addEventListener("coordinador:tickets", (evento) => {
    estadoAsignacion.tickets = Array.isArray(evento.detail) ? evento.detail : [];
    estadoAsignacion.colaAsignacion = estadoAsignacion.tickets.filter(ticketSinAgenteAsignable);
    renderizarGestion();
    renderizarTodosTickets();
  });

  cargarColaAsignacion();
});

function sinAgente(ticket) {
  return ticket.id_agente === null || ticket.id_agente === undefined || ticket.id_agente === "" || Number(ticket.id_agente) === 0;
}

function ticketSinAgenteAsignable(ticket) {
  return ![5, 6].includes(Number(ticket.id_estado)) && sinAgente(ticket);
}

function renderizarGestion() {
  const contenedor = document.getElementById("gestion-contenedor");
  if (!contenedor) return;

  const tickets = estadoAsignacion.colaAsignacion;
  const nota = document.getElementById("nota-gestion");
  const contador = document.getElementById("contador-gestion");
  contador.textContent = `${tickets.length} ticket${tickets.length === 1 ? "" : "s"} sin agente`;
  nota.textContent = "Selecciona un ticket abierto y asígnalo a un agente activo.";

  contenedor.replaceChildren();
  if (!tickets.length) {
    agregarFilaVacia(contenedor, 6, "No hay tickets abiertos sin agente.");
    return;
  }

  tickets.forEach((ticket) => {
    const fila = document.createElement("tr");
    fila.append(
      celda(`#${ticket.id_ticket}`),
      celda(ticket.titulo || "Sin título"),
      celda(ticket.nombre_categoria || "Sin categoría"),
      celda(ticket.nombre_prioridad || "Sin prioridad"),
      celda(ticket.solicitante_nombre || "Sin solicitante"),
    );

    const accion = document.createElement("td");
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "btn-asignar";
    boton.textContent = "Asignar";
    boton.addEventListener("click", () => abrirDialogoAsignacion(ticket));
    accion.appendChild(boton);
    fila.appendChild(accion);
    contenedor.appendChild(fila);
  });
}

function renderizarTodosTickets() {
  const contenedor = document.getElementById("todos-tickets-contenedor");
  if (!contenedor) return;
  const filtro = document.getElementById("filtro-agente")?.value || "todos";
  const tickets = estadoAsignacion.tickets
    .filter((ticket) => filtro === "todos" || (filtro === "sin-asignar" ? sinAgente(ticket) : !sinAgente(ticket)))
    .sort((a, b) => Number(b.id_ticket) - Number(a.id_ticket));

  contenedor.replaceChildren();
  if (!tickets.length) {
    agregarFilaVacia(contenedor, 6, "No hay tickets que coincidan con el filtro.");
    return;
  }

  tickets.forEach((ticket) => {
    const fila = document.createElement("tr");
    const agente = document.createElement("td");
    agente.textContent = ticket.agente_nombre || "Sin asignar";
    if (sinAgente(ticket)) agente.className = "fila-ticket__sin-asignar";

    fila.append(
      celda(`#${ticket.id_ticket}`),
      celda(ticket.titulo || "Sin título"),
      celda(ticket.nombre_categoria || "Sin categoría"),
      celda(ticket.nombre_estado || "Sin estado"),
      agente,
      celda(fechaLegible(ticket.fecha_creacion)),
    );
    contenedor.appendChild(fila);
  });
}

async function cargarColaAsignacion() {
  const idUsuario = localStorage.getItem("id_usuario");
  const nota = document.getElementById("nota-gestion");

  try {
    const url = `../PHP/Clases/tickets_clasificados_sin_asignar.php?id_usuario=${encodeURIComponent(idUsuario || "")}`;
    const respuesta = await fetch(url, { cache: "no-store" });
    const tickets = await respuesta.json();
    if (!respuesta.ok || !Array.isArray(tickets)) {
      throw new Error(tickets.mensaje || `No se pudo cargar la cola (${respuesta.status}).`);
    }

    estadoAsignacion.colaAsignacion = tickets;
    renderizarGestion();
  } catch (error) {
    if (nota) nota.textContent = error.message || "No se pudo cargar la cola de asignación.";
  }
}

async function abrirDialogoAsignacion(ticket) {
  if (!ticketSinAgenteAsignable(ticket)) {
    mostrarMensajeGestion("Este ticket ya no está abierto y sin asignar. Actualiza la lista.");
    return;
  }

  estadoAsignacion.ticketSeleccionado = ticket;
  document.getElementById("resumen-ticket-asignacion").textContent = `#${ticket.id_ticket} · ${ticket.titulo || "Sin título"}`;
  document.getElementById("comentario-asignacion").value = "";
  document.getElementById("mensaje-asignacion").textContent = "";
  const select = document.getElementById("agente-asignacion");
  const confirmar = document.getElementById("confirmar-asignacion");
  select.replaceChildren(new Option("Cargando agentes...", ""));
  select.disabled = true;
  confirmar.disabled = true;
  document.getElementById("dialogo-asignacion").showModal();

  try {
    const idUsuario = localStorage.getItem("id_usuario");
    const respuesta = await fetch(`../PHP/Clases/listar_agentes_activos.php?id_usuario=${encodeURIComponent(idUsuario || "")}`, { cache: "no-store" });
    const agentes = await respuesta.json();
    if (!respuesta.ok || !Array.isArray(agentes)) {
      throw new Error(agentes.mensaje || "No se pudo cargar la lista de agentes.");
    }

    select.replaceChildren(new Option("Selecciona un agente", ""));
    agentes.forEach((agente) => {
      select.add(new Option(`${agente.nombre} · ${agente.en_curso} en curso`, agente.id_usuario));
    });
    select.disabled = agentes.length === 0;
    confirmar.disabled = agentes.length === 0;
    if (!agentes.length) {
      document.getElementById("mensaje-asignacion").textContent = "No hay agentes activos disponibles.";
    }
  } catch (error) {
    select.replaceChildren(new Option("No se pudieron cargar los agentes", ""));
    document.getElementById("mensaje-asignacion").textContent = error.message;
  }
}

async function confirmarAsignacion(evento) {
  evento.preventDefault();
  const ticket = estadoAsignacion.ticketSeleccionado;
  const idAgente = document.getElementById("agente-asignacion").value;
  const mensaje = document.getElementById("mensaje-asignacion");
  const confirmar = document.getElementById("confirmar-asignacion");

  if (!ticket || !idAgente) {
    mensaje.textContent = "Selecciona un agente para continuar.";
    return;
  }

  confirmar.disabled = true;
  mensaje.textContent = "Asignando ticket...";
  try {
    const respuesta = await fetch("../PHP/Clases/asignar_ticket.php", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        id_usuario: localStorage.getItem("id_usuario") || "",
        id_ticket: String(ticket.id_ticket),
        id_agente: idAgente,
        comentario: document.getElementById("comentario-asignacion").value.trim(),
      }),
    });
    const datos = await respuesta.json();
    if (!respuesta.ok || !datos.exito) throw new Error(datos.mensaje || "No se pudo asignar el ticket.");

    cerrarDialogoAsignacion();
    mostrarMensajeGestion(datos.mensaje);
    await cargarColaAsignacion();
    document.dispatchEvent(new Event("coordinador:actualizar"));
  } catch (error) {
    mensaje.textContent = error.message;
    confirmar.disabled = false;
  }
}

function cerrarDialogoAsignacion() {
  const dialogo = document.getElementById("dialogo-asignacion");
  if (dialogo?.open) dialogo.close();
  estadoAsignacion.ticketSeleccionado = null;
}

function mostrarMensajeGestion(texto) {
  const nota = document.getElementById("nota-gestion");
  if (nota) nota.textContent = texto;
}

function agregarFilaVacia(contenedor, columnas, texto) {
  const fila = document.createElement("tr");
  const celdaVacia = document.createElement("td");
  celdaVacia.colSpan = columnas;
  celdaVacia.className = "fila-vacia";
  celdaVacia.textContent = texto;
  fila.appendChild(celdaVacia);
  contenedor.appendChild(fila);
}

function celda(valor) {
  const elemento = document.createElement("td");
  elemento.textContent = String(valor || "");
  return elemento;
}

function fechaLegible(fecha) {
  const partes = String(fecha || "").match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]} ${partes[4]}:${partes[5]}` : (fecha || "Sin fecha");
}