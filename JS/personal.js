// Inicialización del panel de Personal.
// El renderizado de tickets vive en personal_portal.js, que se carga después.
document.addEventListener("DOMContentLoaded", () => {
  const usuarioLogueado = localStorage.getItem("usuario");
  const spanNombreUsuario = document.getElementById("nombre-usuario");

  if (!localStorage.getItem("id_usuario")) {
    window.location.href = "../HTML/index.html";
    return;
  }

  if (spanNombreUsuario && usuarioLogueado) {
    spanNombreUsuario.textContent = usuarioLogueado;
  }

  llamartabla();

  document.getElementById("btn-actualizar-tabla")?.addEventListener("click", llamartabla);
});

function cerrarsesion() {
  localStorage.clear();
  window.location.href = "../HTML/index.html";
}
