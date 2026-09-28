const usuario = localStorage.getItem("usuario");
const id_usuario = localStorage.getItem("id_usuario");
const contenedorModal = document.getElementById("textoModal");
const formularioCrearTicket = document.getElementById(
  "formulario-crear-ticket",
);
const selectCategoria = document.getElementById("categoria-ticket");
const selectPrioridad = document.getElementById("prioridad-ticket");
const titulo = document.getElementById("titulo-ticket");
const descripcion = document.getElementById("descripcion-ticket");
const categoria = document.getElementById("categoria-ticket");
const prioridad = document.getElementById("prioridad-ticket");

if (!usuario) {
  window.location.href = "../HTML/index.html";
} else {
  const nombreUsuario = document.getElementById("nombre-usuario");

  if (nombreUsuario) {
    nombreUsuario.textContent = usuario;
  }
}

document.getElementById("loginForm").addEventListener("submit", function (event) {

    event.preventDefault(); // Evitamos que el formulario se envíe de forma tradicional
    procesarTickets();
  });
cargarCategoriasTickets();
cargarPrioridadesTickets();

function cargarPrioridadesTickets() {
  fetch("../PHP/Clases/llamar_prioridad_tickets.php").then((respuesta) =>
    respuesta.json().then((prioridades_Tickets) => {
      const SelectPrioridadTickets =
        document.getElementById("prioridad-ticket");
      prioridades_Tickets.forEach((prioridad) => {
        const option = document.createElement("option");
        option.value = prioridad.id_prioridad;
        option.textContent = prioridad.nombre;
        SelectPrioridadTickets.appendChild(option);
      });
    }),
  );
}

function procesarTickets() {
  fetch("../PHP/Clases/procesar_tickets.php", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      titulo: titulo.value,
      descripcion: descripcion.value,
      categoria: categoria.value,
      prioridad: prioridad.value,
      id_usuario: id_usuario,
    }),
  })
    .then((respuesta) => respuesta.json()) // Leemos la respuesta como JSON
    .then((datos) => {
      contenedorModal.innerHTML = `<p>${datos.mensaje}</p>`;
      myModal.show();
    });
}

function cargarCategoriasTickets() {
  fetch("../PHP/Clases/llamar_categoria_tickets.php")
    .then((respuesta) => respuesta.json())
    .then((catogorias_tickets) => {
      const SelectCategoria = document.getElementById("categoria-ticket");

      catogorias_tickets.forEach((categoria) => {
        const option = document.createElement("option");
        option.value = categoria.id_categoria;
        option.textContent = categoria.nombre;
        SelectCategoria.appendChild(option);
      });
    });
}
