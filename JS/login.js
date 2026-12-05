let myModal = null;
const contenedorModal = document.getElementById("textoModal");
const usuario = document.getElementById("usuario");
const password = document.getElementById("password");
const formulario = document.getElementById("loginForm");
const selectorRol = document.getElementById("rol");
const botonEnviar = document.getElementById("btnSubmit");
let loginEnProceso = false;

document.addEventListener("DOMContentLoaded", () => {
  myModal = new bootstrap.Modal(document.getElementById("mymodal"));
  llamar_categorias();
});

function llamar_categorias() {
  fetch("../PHP/Clases/llamarRol.php")
    .then((respuesta) => {
      if (!respuesta.ok) throw new Error("No se pudieron cargar los roles.");
      return respuesta.json();
    })
    .then((roles) => {
      selectorRol.replaceChildren(new Option("Selecciona tu rol", "", true, true));
      selectorRol.options[0].disabled = true;

      roles.forEach((rol) => {
        const option = document.createElement("option");
        option.value = rol.id_rol;
        option.textContent = rol.nombre_rol;
        selectorRol.appendChild(option);
      });
    })
    .catch((error) => {
      console.error("Error al cargar roles:", error);
    });
}

formulario.addEventListener("submit", (event) => {
  event.preventDefault();
  validarFormulario();
});

async function validarFormulario() {
  if (loginEnProceso) return;

  const opcionRol = selectorRol.selectedOptions[0];
  if (!opcionRol || !opcionRol.value) {
    selectorRol.setCustomValidity("Selecciona el rol con el que deseas ingresar.");
    selectorRol.reportValidity();
    selectorRol.setCustomValidity("");
    return;
  }

  const rolSeleccionado = opcionRol.textContent
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("es");
  const destinos = [
    { nombre: "coordinador", coincide: rolSeleccionado.includes("coordinador") },
    { nombre: "agente", coincide: rolSeleccionado.includes("agente") },
    { nombre: "personal", coincide: rolSeleccionado.includes("personal") },
  ];
  const destino = destinos.find((rol) => rol.coincide)?.nombre;

  if (!destino) {
    mostrarMensaje("Acceso Denegado", "El rol seleccionado no tiene un panel de inicio configurado.");
    return;
  }

  loginEnProceso = true;
  botonEnviar.disabled = true;
  let accesoValidado = false;

  try {
    const respuesta = await fetch("../PHP/Clases/procesar.php", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        correo: usuario.value,
        contrasena: password.value,
      }),
    });

    if (!respuesta.ok) {
      throw new Error(`El servidor respondió con estado ${respuesta.status}.`);
    }

    const datos = await respuesta.json();
    if (!datos.bandera) {
      mostrarMensaje("Acceso Denegado", datos.mensaje || "Usuario o contraseña incorrectos.");
      return;
    }

    if (String(datos.id_rol) !== String(selectorRol.value)) {
      mostrarMensaje("Acceso Denegado", "Tu cuenta no tiene asignado el rol seleccionado.");
      return;
    }

    localStorage.setItem("usuario", datos.usuario);
    localStorage.setItem("id_usuario", datos.id_usuario);
    localStorage.setItem("rol", destino);
    accesoValidado = true;

    mostrarMensaje("¡Bienvenido a Help Desk!", datos.mensaje || `Bienvenido ${datos.usuario}`);
    setTimeout(() => {
      window.location.href = `../${destino}/index.html`;
    }, 1500);
  } catch (error) {
    console.error("Error al validar el formulario:", error);
    mostrarMensaje("No se pudo iniciar sesión", "Ocurrió un error al validar tus datos. Inténtalo de nuevo.");
  } finally {
    if (!accesoValidado) {
      loginEnProceso = false;
      botonEnviar.disabled = false;
    }
  }
}

function mostrarMensaje(titulo, mensaje) {
  document.getElementById("tituloModal").textContent = titulo;
  contenedorModal.textContent = mensaje;
  myModal.show();
}
