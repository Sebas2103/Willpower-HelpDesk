let temporizadorChatTicket = null;

function mostrarChatTicket(contenedor, idTicket) {
  if (temporizadorChatTicket) window.clearInterval(temporizadorChatTicket);

  const seccion = document.createElement("section");
  seccion.className = "chat-ticket";
  seccion.setAttribute("aria-label", "Chat privado entre personal y agente");

  const encabezado = document.createElement("div");
  encabezado.className = "chat-ticket__encabezado";
  const titulo = document.createElement("h5");
  titulo.textContent = "Chat del ticket";
  const actualizar = document.createElement("button");
  actualizar.type = "button";
  actualizar.className = "chat-ticket__actualizar";
  actualizar.textContent = "Actualizar";
  encabezado.append(titulo, actualizar);

  const lista = document.createElement("div");
  lista.className = "chat-ticket__mensajes";
  lista.setAttribute("aria-live", "polite");
  const aviso = document.createElement("p");
  aviso.className = "chat-ticket__aviso";
  aviso.setAttribute("role", "status");

  const formulario = document.createElement("form");
  formulario.className = "chat-ticket__formulario";
  const entrada = document.createElement("textarea");
  entrada.name = "mensaje";
  entrada.rows = 2;
  entrada.maxLength = 2000;
  entrada.required = true;
  entrada.placeholder = "Escribe un mensaje para el agente o el personal...";
  entrada.setAttribute("aria-label", "Mensaje del chat");
  const enviar = document.createElement("button");
  enviar.type = "submit";
  enviar.className = "btn-primario";
  enviar.textContent = "Enviar";
  formulario.append(entrada, enviar);
  seccion.append(encabezado, lista, aviso, formulario);
  contenedor.appendChild(seccion);

  let cargando = false;
  const cargarMensajes = async () => {
    if (cargando) return;
    cargando = true;
    try {
      const parametros = new URLSearchParams({
        id_usuario: localStorage.getItem("id_usuario") || "",
        id_ticket: String(idTicket),
      });
      const respuesta = await fetch(`../PHP/Clases/mensajes_ticket.php?${parametros}`, { cache: "no-store" });
      const mensajes = await respuesta.json();
      if (!respuesta.ok || !Array.isArray(mensajes)) {
        throw new Error(mensajes.mensaje || "No se pudieron cargar los mensajes.");
      }

      lista.replaceChildren();
      if (!mensajes.length) {
        const vacio = document.createElement("p");
        vacio.className = "chat-ticket__vacio";
        vacio.textContent = "Aún no hay mensajes. Inicia la conversación sobre la solución.";
        lista.appendChild(vacio);
      } else {
        mensajes.forEach((mensaje) => {
          const item = document.createElement("article");
          item.className = `chat-ticket__mensaje${String(mensaje.id_usuario) === localStorage.getItem("id_usuario") ? " chat-ticket__mensaje--propio" : ""}`;
          const detalle = document.createElement("div");
          detalle.className = "chat-ticket__detalle";
          const autor = document.createElement("strong");
          autor.textContent = `${mensaje.nombre_usuario} · ${mensaje.nombre_rol}`;
          const fecha = document.createElement("time");
          fecha.textContent = mensaje.fecha_creacion;
          detalle.append(autor, fecha);
          const texto = document.createElement("p");
          texto.textContent = mensaje.mensaje;
          item.append(detalle, texto);
          lista.appendChild(item);
        });
        lista.scrollTop = lista.scrollHeight;
      }
      aviso.textContent = "";
    } catch (error) {
      aviso.textContent = error.message || "No se pudo actualizar el chat.";
    } finally {
      cargando = false;
    }
  };

  actualizar.addEventListener("click", cargarMensajes);
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const mensaje = entrada.value.trim();
    if (!mensaje) return;

    enviar.disabled = true;
    aviso.textContent = "";
    try {
      const respuesta = await fetch("../PHP/Clases/mensajes_ticket.php", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          id_usuario: localStorage.getItem("id_usuario") || "",
          id_ticket: String(idTicket),
          mensaje,
        }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok || !datos.exito) throw new Error(datos.mensaje || "No se pudo enviar el mensaje.");
      entrada.value = "";
      await cargarMensajes();
    } catch (error) {
      aviso.textContent = error.message || "No se pudo enviar el mensaje.";
    } finally {
      enviar.disabled = false;
    }
  });

  cargarMensajes();
  temporizadorChatTicket = window.setInterval(() => {
    const modal = seccion.closest(".modal");
    // Si el chat está dentro de un modal, solo actualizar mientras esté abierto.
    // Si está fuera de un modal, actualizar siempre.
    if (!modal || modal.classList.contains("show")) {
      cargarMensajes();
    }
  }, 10000);

  // Detener el polling cuando el modal padre se cierre
  const modalPadre = seccion.closest(".modal");
  if (modalPadre) {
    modalPadre.addEventListener("hidden.bs.modal", () => {
      if (temporizadorChatTicket) {
        window.clearInterval(temporizadorChatTicket);
        temporizadorChatTicket = null;
      }
    }, { once: true });
  }
}
