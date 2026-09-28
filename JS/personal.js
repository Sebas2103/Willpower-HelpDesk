// Inicialización segura del modal de Bootstrap
const modalElement = document.getElementById("modalDetalleTicket");
const myModal = modalElement ? new bootstrap.Modal(modalElement) : null;
const contenedorModal = document.getElementById("textoModal");

// Inicialización al cargar la página
document.addEventListener("DOMContentLoaded", () => {
  const usuarioLogueado = localStorage.getItem("usuario");
  const spanNombreUsuario = document.getElementById("nombre-usuario");
  
  if (spanNombreUsuario && usuarioLogueado) {
    spanNombreUsuario.textContent = usuarioLogueado;
  }

  llamar_categorias();
  llamartabla();
});

// Función para cargar categorías o roles si aplica
function llamar_categorias() {
  const selectRol = document.getElementById("rol");
  if (!selectRol) return;

  fetch("../PHP/Clases/llamarRol.php")
    .then((respuesta) => respuesta.json())
    .then((roles) => {
      selectRol.innerHTML = '<option value="" disabled selected>Seleccione un rol</option>';
      roles.forEach((rol) => {
        const option = document.createElement("option");
        option.value = rol.id_rol;
        option.textContent = rol.nombre_rol;
        selectRol.appendChild(option);
      });
    })
    .catch((error) => console.error("Error al cargar roles:", error));
}

// Función principal para poblar la tabla con datos reales de la BD
function llamartabla() {
  fetch("../PHP/Clases/llamar_tabla.php")
    .then((respuesta) => {
      if (!respuesta.ok) throw new Error("Error en la red al obtener registros.");
      return respuesta.json();
    })
    .then((datos) => {
      const contenedorTickets = document.getElementById("tickets-contenedor") || document.querySelector("table tbody");
      const contadorTickets = document.getElementById("contador-tickets");

      if (!contenedorTickets) return;

      contenedorTickets.innerHTML = "";
      const listaTickets = Array.isArray(datos) ? datos : [];

      if (listaTickets.length === 0) {
        contenedorTickets.innerHTML = `
          <tr>
            <td colspan="7" style="text-align: center; padding: 20px;">No hay tickets registrados.</td>
          </tr>
        `;
        if (contadorTickets) contadorTickets.textContent = "0 tickets";
        return;
      }

      listaTickets.forEach((ticket) => {
        const fila = document.createElement("tr");

        const titulo = ticket.titulo || "Sin título";
        const categoria = ticket.nombre_categoria || "Sin categoría";
        const prioridad = ticket.nombre_prioridad || "Sin prioridad";
        const estado = ticket.nombre_estado || "Sin estado";
        const fecha = ticket.fecha_creacion || "Sin fecha";

        fila.innerHTML = `
          <td><strong>#${ticket.id_ticket}</strong></td>
          <td>${titulo}</td>
          <td>${categoria}</td>
          <td><span class="etiqueta-prioridad" data-prioridad="${prioridad}">${prioridad}</span></td>
          <td><span class="etiqueta-estado">${estado}</span></td>
          <td>${fecha}</td>
          <td><button type="button" class="btn btn-sm btn-primary btn-ver-detalle" data-ticket="${ticket.id_ticket}">Ver detalle</button></td>
        `;

        contenedorTickets.appendChild(fila);
      });

      if (contadorTickets) {
        contadorTickets.textContent = `${listaTickets.length} ticket${listaTickets.length === 1 ? "" : "s"}`;
      }

      configurarEventosDetalle(listaTickets);
    })
    .catch((error) => console.error("Error al cargar la tabla:", error));
}
// Configurar clics en los botones "Ver detalle" para abrir el Modal centrado y con colores correctos
function configurarEventosDetalle(listaTickets) {
  const botonesDetalle = document.querySelectorAll(".btn-ver-detalle");

  botonesDetalle.forEach((boton) => {
    boton.addEventListener("click", (e) => {
      const idTicket = e.target.getAttribute("data-ticket");
      const ticketEncontrado = listaTickets.find((t) => String(t.id_ticket) === String(idTicket));

      if (ticketEncontrado && contenedorModal) {
        const descripcionTexto = 
          ticketEncontrado.descripcion || 
          ticketEncontrado.ticket_descripcion || 
          ticketEncontrado.detalle || 
          "Sin descripción proporcionada.";

        const prioridad = ticketEncontrado.nombre_prioridad || "Normal";
        const estado = ticketEncontrado.nombre_estado || "Abierto";

        // Incluimos la misma clase 'etiqueta-prioridad' para que tome el color exacto de la tabla
        contenedorModal.innerHTML = `
          <h4 style="color: #2b3035; font-size: 1.25rem; font-weight: 700; margin-bottom: 15px;">
            Ticket #${ticketEncontrado.id_ticket}: ${ticketEncontrado.titulo || "Sin título"}
          </h4>
          <p style="margin-bottom: 10px;"><strong>Categoría:</strong> ${ticketEncontrado.nombre_categoria || "Sin categoría"}</p>
          <p style="margin-bottom: 10px;">
            <strong>Prioridad:</strong> <span class="etiqueta-prioridad" data-prioridad="${prioridad}">${prioridad}</span>
          </p>
          <p style="margin-bottom: 15px;">
            <strong>Estado:</strong> <span class="etiqueta-estado">${estado}</span>
          </p>
          <hr style="border-top: 1px solid #e9ecef; margin: 15px 0;">
          <p style="font-weight: 600; margin-bottom: 8px; color: #333;">Descripción del problema:</p>
          <div style="background-color: #f8f9fa; padding: 14px; border-radius: 6px; border: 1px solid #e9ecef; color: #495057; line-height: 1.5;">
            ${descripcionTexto}
          </div>
        `;

        if (myModal) {
          myModal.show();
        }
      }
    });
  });
}