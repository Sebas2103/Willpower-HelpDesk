// Utilidades compartidas con personal.js (cargado antes que este archivo)

function formatearFecha(fecha) {
  const partes = String(fecha || "").match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!partes) return fecha || "Sin fecha";
  return `${partes[3]}/${partes[2]}/${partes[1]} ${partes[4]}:${partes[5]}`;
}

function claseEstado(estado) {
  const clave = String(estado || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("es")
    .replace(/[\s_]+/g, "-");

  const clases = {
    nuevo: "nuevo",
    clasificado: "clasificado",
    asignado: "asignado",
    "en-proceso": "proceso",
    "en-progreso": "proceso",
    proceso: "proceso",
    abierto: "abierto",
    resuelto: "resuelto",
  };

  return clases[clave] || "";
}

function llamartabla() {
  const idUsuario = localStorage.getItem("id_usuario");
  const contenedor = document.getElementById("tickets-contenedor");
  const contador = document.getElementById("contador-tickets");

  if (!contenedor) return;
  if (!idUsuario) {
    window.location.href = "../HTML/index.html";
    return;
  }

  const filaCarga = crearFilaEstado("Cargando tus tickets...", 7);
  contenedor.replaceChildren(filaCarga);

  fetch(`../PHP/Clases/llamar_tabla.php?id_usuario=${encodeURIComponent(idUsuario)}`, {
    cache: "no-store",
  })
    .then(async (respuesta) => {
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudieron cargar tus tickets.");
      }
      if (!Array.isArray(datos)) {
        throw new Error("La respuesta de tickets no tiene el formato esperado.");
      }
      return datos;
    })
    .then((tickets) => {
      const ticketsOrdenados = [...tickets].sort(
        (ticketA, ticketB) => Number(ticketB.id_ticket) - Number(ticketA.id_ticket),
      );
      contenedor.replaceChildren();

      if (!ticketsOrdenados.length) {
        contenedor.appendChild(crearFilaEstado("Todavía no tienes tickets registrados.", 7));
      } else {
        ticketsOrdenados.forEach((ticket) => {
          contenedor.appendChild(crearFilaTicketPersonal(ticket));
        });
      }

      if (contador) {
        contador.textContent = `${ticketsOrdenados.length} ticket${ticketsOrdenados.length === 1 ? "" : "s"}`;
      }
    })
    .catch((error) => {
      contenedor.replaceChildren(crearFilaEstado("No se pudieron cargar tus tickets. Intenta actualizar la lista.", 7));
      if (contador) contador.textContent = "Error al cargar";
      console.error("Error al consultar los tickets de Personal:", error);
    });
}

function crearFilaTicketPersonal(ticket) {
  const fila = document.createElement("tr");
  const valores = [
    `#${ticket.id_ticket || "—"}`,
    ticket.titulo || "Sin título",
    ticket.nombre_categoria || "Sin categoría",
  ];

  valores.forEach((valor, indice) => {
    const celda = document.createElement("td");
    if (indice === 0) {
      const numero = document.createElement("strong");
      numero.textContent = valor;
      celda.appendChild(numero);
    } else {
      celda.textContent = valor;
    }
    fila.appendChild(celda);
  });

  const celdaPrioridad = document.createElement("td");
  const prioridad = ticket.nombre_prioridad || "Sin prioridad";
  const etiquetaPrioridad = document.createElement("span");
  etiquetaPrioridad.className = "etiqueta-prioridad";
  etiquetaPrioridad.dataset.prioridad = prioridad;
  etiquetaPrioridad.textContent = prioridad;
  celdaPrioridad.appendChild(etiquetaPrioridad);
  fila.appendChild(celdaPrioridad);

  const celdaEstado = document.createElement("td");
  const estado = ticket.nombre_estado || "Sin estado";
  const etiquetaEstado = document.createElement("span");
  const clase = claseEstado(estado);
  etiquetaEstado.className = `etiqueta-estado${clase ? ` etiqueta-estado--${clase}` : ""}`;
  etiquetaEstado.textContent = estado;
  celdaEstado.appendChild(etiquetaEstado);
  fila.appendChild(celdaEstado);

  const celdaFecha = document.createElement("td");
  celdaFecha.textContent = formatearFecha(ticket.fecha_creacion);
  fila.appendChild(celdaFecha);

  const celdaAccion = document.createElement("td");
  const botonDetalle = document.createElement("button");
  botonDetalle.type = "button";
  botonDetalle.className = "btn-ver-detalle";
  botonDetalle.textContent = "Ver detalle";
  botonDetalle.addEventListener("click", () => mostrarDetalleTicketPersonal(ticket));
  celdaAccion.appendChild(botonDetalle);
  fila.appendChild(celdaAccion);

  return fila;
}

function mostrarDetalleTicketPersonal(ticket) {
  const contenedorModalPersonal = document.getElementById("textoModal");
  if (!contenedorModalPersonal) return;

  const contenido = document.createDocumentFragment();
  const titulo = document.createElement("h4");
  titulo.className = "detalle-ticket__titulo";
  titulo.textContent = `Ticket #${ticket.id_ticket}: ${ticket.titulo || "Sin título"}`;
  contenido.appendChild(titulo);
  contenido.appendChild(crearCampoDetallePersonal("Categoría", ticket.nombre_categoria || "Sin categoría"));
  contenido.appendChild(crearCampoDetallePersonal("Prioridad", ticket.nombre_prioridad || "Sin prioridad"));
  contenido.appendChild(crearCampoDetallePersonal("Estado", ticket.nombre_estado || "Sin estado"));

  const tituloDescripcion = document.createElement("p");
  tituloDescripcion.textContent = "Descripción del problema";
  contenido.appendChild(tituloDescripcion);

  const descripcion = document.createElement("div");
  descripcion.className = "detalle-ticket__descripcion";
  descripcion.textContent = ticket.ticket_descripcion || ticket.descripcion || "Sin descripción proporcionada.";
  contenido.appendChild(descripcion);

  if (Number(ticket.id_agente) > 0) {
    mostrarChatTicket(contenido, ticket.id_ticket);
  } else {
    const avisoChat = document.createElement("p");
    avisoChat.className = "chat-ticket__aviso";
    avisoChat.textContent = "El chat estará disponible cuando el coordinador asigne un agente al ticket.";
    contenido.appendChild(avisoChat);
  }

  contenedorModalPersonal.replaceChildren(contenido);
  const modal = document.getElementById("modalDetalleTicket");
  if (modal && window.bootstrap) {
    bootstrap.Modal.getOrCreateInstance(modal).show();
  }
}

function crearCampoDetallePersonal(etiqueta, valor) {
  const campo = document.createElement("p");
  const nombre = document.createElement("strong");
  nombre.textContent = `${etiqueta}: `;
  campo.append(nombre, document.createTextNode(valor));
  return campo;
}

function crearFilaEstado(texto, columnas) {
  const fila = document.createElement("tr");
  const celda = document.createElement("td");
  celda.colSpan = columnas;
  celda.className = "fila-vacia";
  celda.textContent = texto;
  fila.appendChild(celda);
  return fila;
}
