const usuarioLogueado = localStorage.getItem("usuario");
const idUsuario = localStorage.getItem("id_usuario");

// Cache de tickets para filtrar sin volver a llamar al servidor
let ticketsCache = [];

document.addEventListener("DOMContentLoaded", () => {
  const spanNombreUsuario = document.getElementById("nombre-usuario");

  if (spanNombreUsuario && usuarioLogueado) {
    spanNombreUsuario.textContent = usuarioLogueado;
  }

  document.getElementById("btn-cerrar-sesion")?.addEventListener("click", () => {
    localStorage.clear();
    window.location.href = "../HTML/index.html";
  });

  // Botón actualizar: recarga datos del servidor y reaaplica el filtro activo
  document.getElementById("btn-actualizar")?.addEventListener("click", llamarMisTickets);

  // Filtro de estado: aplica sobre los datos ya cargados
  document.getElementById("filtro-estado")?.addEventListener("change", () => {
    renderizarTablaTickets(ticketsCache);
  });

  // Formulario de cambio de estado (iniciar / resolver)
  const formulario = document.getElementById("formulario-estado");
  if (formulario) {
    formulario.addEventListener("submit", async (evento) => {
      evento.preventDefault();

      const idTicket = document.getElementById("id-ticket-estado").value;
      const accion = document.getElementById("accion-estado").value;
      const comentario = document.getElementById("comentario-estado").value.trim();
      const boton = document.getElementById("btn-confirmar-estado");
      const aviso = document.getElementById("aviso-estado");

      boton.disabled = true;
      aviso.textContent = "Guardando...";
      let completado = false;

      try {
        const respuesta = await fetch("../PHP/Clases/cambiar_estado_ticket.php", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            id_usuario: idUsuario || "",
            id_ticket: idTicket,
            accion,
            comentario,
          }),
        });
        const datos = await respuesta.json();
        if (!respuesta.ok || !datos.exito) {
          throw new Error(datos.mensaje || "No se pudo cambiar el estado del ticket.");
        }

        completado = true;
        aviso.textContent = datos.mensaje;
        boton.textContent = "Listo";
        document.querySelector("#formulario-estado [data-bs-dismiss='modal']").textContent = "Cerrar";
        llamarMisTickets();
        llamarTicketsResueltos();
        llamarTarjeta();
      } catch (error) {
        aviso.textContent = error.message;
      } finally {
        boton.disabled = completado;
      }
    });
  }

  llamarTarjeta();
  llamarMisTickets();
  llamarTicketsResueltos();
});

/** Devuelve true si la fecha tiene menos de 24 horas */
function esTicketNuevo(fechaStr) {
  if (!fechaStr) return false;
  return (Date.now() - new Date(fechaStr).getTime()) < 24 * 60 * 60 * 1000;
}

function llamarMisTickets() {
  fetch("../PHP/Clases/llamar_mis_tickets.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ id_usuario: idUsuario }),
  })
  .then(async (respuesta) => {
    const datos = await respuesta.json();
    ticketsCache = datos || [];
    renderizarTablaTickets(ticketsCache);
  })
  .catch(error => {
    console.error("Error al cargar los tickets:", error);
  });
}

function renderizarTablaTickets(datos) {
  const contenedor = document.getElementById("tickets-contenedor");
  const contadorTickets = document.getElementById("contador-tickets");
  const filtro = (document.getElementById("filtro-estado")?.value || "").trim().toLowerCase();

  // Aplicar filtro de estado
  // valor vacío = pendientes (Asignado + En proceso); valor específico = solo ese estado
  const datosFiltrados = filtro
    ? datos.filter(t => String(t["estado"] || "").toLowerCase() === filtro)
    : datos.filter(t => {
        const e = String(t["estado"] || "").toLowerCase();
        return e === "asignado" || e === "en proceso";
      });

  contenedor.innerHTML = "";

  if (!datosFiltrados || datosFiltrados.length === 0) {
    contenedor.innerHTML = `<tr><td colspan="8" class="text-center py-4">No hay tickets para mostrar.</td></tr>`;
    if (contadorTickets) contadorTickets.textContent = "0 tickets";
    return;
  }

  if (contadorTickets) {
    contadorTickets.textContent = `${datosFiltrados.length} ticket${datosFiltrados.length > 1 ? "s" : ""}`;
  }

  // Ordenar: primero nuevos (< 24h), luego por fecha descendente
  const ordenados = [...datosFiltrados].sort((a, b) => {
    const nuevoA = esTicketNuevo(a["fecha_creacion"]) ? 1 : 0;
    const nuevoB = esTicketNuevo(b["fecha_creacion"]) ? 1 : 0;
    if (nuevoB !== nuevoA) return nuevoB - nuevoA;
    return new Date(b["fecha_creacion"]) - new Date(a["fecha_creacion"]);
  });

  ordenados.forEach(ticket => {
    const afectaPaciente = ticket["prioridad_paciente"] > 0;
    const marcaPaciente = afectaPaciente
      ? '<span class="badge bg-danger me-1" title="Afecta a pacientes">🚨</span>'
      : "";

    const fechaCreacion = ticket["fecha_creacion"] || "";
    const nuevo = esTicketNuevo(fechaCreacion);
    const marcaNuevo = nuevo ? '<span class="badge-nuevo me-1">Nuevo</span>' : "";

    const tr = document.createElement("tr");
    if (nuevo) tr.classList.add("fila-nueva");

    tr.innerHTML = `
      <td>#${ticket["id_ticket"]}</td>
      <td>${marcaNuevo}${marcaPaciente}${ticket["titulo"]}</td>
      <td>${ticket["solicitante"]}</td>
      <td>${ticket["categoria"]}</td>
      <td>${ticket["prioridad"]}</td>
      <td><span class="badge bg-secondary">${ticket["estado"]}</span></td>
      <td>${fechaCreacion}</td>
      <td>
        <button type="button" class="btn btn-sm btn-primario btn-detalle-agente">
          Ver detalle
        </button>
      </td>
    `;
    contenedor.appendChild(tr);
    tr.querySelector(".btn-detalle-agente").addEventListener("click", () => mostrarDetalleAgente(ticket));
  });
}

function mostrarDetalleAgente(ticket) {
  const contenedor = document.getElementById("textoModal");
  const modal = document.getElementById("modalDetalleTicket");
  if (!contenedor || !modal) return;

  const idTicket = ticket["id_ticket"];
  const titulo = document.createElement("h4");
  titulo.className = "detalle-ticket__titulo";
  titulo.textContent = `Ticket #${idTicket}: ${ticket["titulo"] || "Sin título"}`;
  const descripcion = document.createElement("div");
  descripcion.className = "detalle-ticket__descripcion";
  descripcion.textContent = ticket["descripcion"] || "Sin observaciones.";
  const categoria = document.createElement("p");
  categoria.textContent = `Categoría: ${ticket["categoria"] || "Sin categoría"}`;
  const prioridad = document.createElement("p");
  prioridad.textContent = `Prioridad: ${ticket["prioridad"] || "Sin prioridad"}`;
  const estado = document.createElement("p");
  estado.textContent = `Estado: ${ticket["estado"] || "Sin estado"}`;

  contenedor.replaceChildren(titulo, categoria, prioridad, estado, descripcion);
  mostrarChatTicket(contenedor, idTicket);

  const acciones = document.getElementById("acciones-ticket");
  if (acciones) {
    acciones.replaceChildren();
    const estadoActual = String(ticket["estado"] || "").toLowerCase();

    if (!estadoActual.includes("resuelt") && !estadoActual.includes("cerrad")) {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "btn btn-sm btn-primario";

      if (estadoActual.includes("proceso")) {
        boton.textContent = "Marcar como resuelto";
        boton.dataset.accion = "resolver";
      } else {
        boton.textContent = "Iniciar";
        boton.dataset.accion = "iniciar";
      }

      boton.addEventListener("click", () => abrirModalEstado(idTicket, boton.dataset.accion));
      acciones.appendChild(boton);
    }
  }

  bootstrap.Modal.getOrCreateInstance(modal).show();
}

function abrirModalEstado(idTicket, accion) {
  document.getElementById("id-ticket-estado").value = String(idTicket);
  document.getElementById("accion-estado").value = accion;
  document.getElementById("comentario-estado").value = "";
  document.getElementById("aviso-estado").textContent = "";
  document.getElementById("btn-confirmar-estado").disabled = false;
  document.getElementById("formulario-estado").querySelector("[data-bs-dismiss='modal']").textContent = "Cancelar";

  document.getElementById("resumen-estado").textContent =
    accion === "resolver"
      ? `Confirmar finalizacion del ticket #${idTicket}. Se notificara al solicitante.`
      : `Confirmar que el ticket #${idTicket} comenzara a procesarse.`;
  document.getElementById("btn-confirmar-estado").textContent =
    accion === "resolver" ? "Marcar como resuelto" : "Iniciar";

  bootstrap.Modal.getOrCreateInstance(document.getElementById("modalEstado")).show();
}



function llamarTicketsResueltos() {
  fetch("../PHP/Clases/llamar_tarjetaticketsResueltos.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ id_usuario: idUsuario }),
  })
  .then((respuesta) => {
    if (!respuesta.ok) throw new Error("Error en la respuesta del servidor");
    return respuesta.json();
  })
  .then((datos) => {
    const contenedor = document.getElementById("resueltos-contenedor");
    const contadorResueltos = document.getElementById("contador-resueltos");

    if (!contenedor) return;
    contenedor.innerHTML = "";

    if (!datos || datos.length === 0) {
      contenedor.innerHTML = `<tr><td colspan="6" class="text-center py-4">No hay tickets resueltos.</td></tr>`;
      if (contadorResueltos) contadorResueltos.textContent = "0 tickets";
      return;
    }

    if (contadorResueltos) {
      contadorResueltos.textContent = `${datos.length} ticket${datos.length > 1 ? "s" : ""}`;
    }

    datos.forEach(ticket => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>#${ticket["id_ticket"]}</td>
        <td>${ticket["titulo"]}</td>
        <td>${ticket["solicitante"]}</td>
        <td>${ticket["categoria"]}</td>
        <td><span class="badge bg-success">${ticket["estado"]}</span></td>
        <td>${ticket["fecha_creacion"]}</td>
        <td></td>
      `;
      contenedor.appendChild(tr);
    });
  })
  .catch((error) => {
    console.error("Error al cargar los tickets resueltos:", error);
  });
}

function llamarTarjeta() {
  if (!idUsuario) {
    console.error("No se encontró el id del usuario en la sesión.");
    return;
  }

  fetch("../PHP/Clases/llamar_tarjeta.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ id_usuario: idUsuario }),
  })
    .then(async (respuesta) => {
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        throw new Error(datos.mensaje || `El servidor respondió con estado ${respuesta.status}.`);
      }
      return datos;
    })
    .then((tarjeta) => {
      if (!tarjeta || typeof tarjeta !== "object" || Array.isArray(tarjeta)) {
        throw new Error("La respuesta del resumen tiene un formato inesperado.");
      }
      document.getElementById("conteo-asignado").textContent = tarjeta.por_iniciar ?? 0;
      document.getElementById("conteo-en-proceso").textContent = tarjeta.en_proceso ?? 0;
      document.getElementById("conteo-resuelto").textContent = tarjeta.resueltos ?? 0;
      document.getElementById("conteo-pacientes").textContent = tarjeta.pacientes ?? 0;
    })
    .catch((error) => console.error("Error al cargar el resumen:", error));
}
