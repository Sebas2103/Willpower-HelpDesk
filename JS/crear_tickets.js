const usuario = localStorage.getItem("usuario");
const idUsuario = localStorage.getItem("id_usuario");

if (!usuario || !idUsuario) {
  window.location.href = "../HTML/index.html";
}

const formulario = document.getElementById("formulario-crear-ticket");
const selectorProblema = document.getElementById("problema-ticket");
const selectorPrioridad = document.getElementById("prioridad-ticket");
const observaciones = document.getElementById("observaciones-ticket");
const modalResultado = document.getElementById("mymodal");
const textoModal = document.getElementById("textoModal");
const botonEnviar = document.getElementById("btn-enviar-ticket");
const nombreUsuario = document.getElementById("nombre-usuario");

if (nombreUsuario) nombreUsuario.textContent = usuario;

async function cargarProblemas() {
  try {
    const respuesta = await fetch("../PHP/Clases/catalogo_problemas.php", { cache: "no-store" });
    const problemas = await respuesta.json();
    if (!respuesta.ok || !Array.isArray(problemas)) {
      throw new Error(problemas.mensaje || "No se pudo cargar el catálogo de problemas.");
    }

    selectorProblema.replaceChildren(new Option("Selecciona el problema", ""));
    problemas.forEach((problema) => {
      const opcion = new Option(problema.titulo, problema.clave);
      opcion.dataset.prioridad = problema.nombre_prioridad;
      selectorProblema.add(opcion);
    });
    selectorProblema.disabled = problemas.length === 0;
  } catch (error) {
    selectorProblema.replaceChildren(new Option("No se pudo cargar el catálogo", ""));
    selectorProblema.disabled = true;
    mostrarResultado(error.message);
  }
}

selectorProblema.addEventListener("change", () => {
  const problema = selectorProblema.selectedOptions[0];
  selectorPrioridad.value = problema?.dataset.prioridad || "";
});

formulario.addEventListener("reset", () => {
  window.setTimeout(() => {
    selectorPrioridad.value = "";
  }, 0);
});

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (!formulario.reportValidity()) return;

  botonEnviar.disabled = true;
  try {
    const respuesta = await fetch("../PHP/Clases/procesar_tickets.php", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        problema: selectorProblema.value,
        observaciones: observaciones.value.trim(),
        id_usuario: idUsuario,
      }),
    });
    const datos = await respuesta.json();
    if (!respuesta.ok || !datos.bandera) {
      throw new Error(datos.mensaje || "No se pudo crear el ticket.");
    }

    mostrarResultado(datos.mensaje);
    formulario.reset();
  } catch (error) {
    console.error("Error al crear el ticket:", error);
    mostrarResultado(error.message || "No se pudo crear el ticket. Intenta de nuevo.");
  } finally {
    botonEnviar.disabled = false;
  }
});

function mostrarResultado(mensaje) {
  textoModal.textContent = mensaje;
  bootstrap.Modal.getOrCreateInstance(modalResultado).show();
}

function cerrarsesion() {
  localStorage.clear();
  window.location.href = "../HTML/index.html";
}

cargarProblemas();
