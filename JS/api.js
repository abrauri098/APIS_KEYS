const API_URL = "https://jsonplaceholder.typicode.com";

let usuarios = [];
let usuarioSeleccionado = null;
let tabActual = "datos";

const estadoUsuarios = document.getElementById("estado-usuarios");
const listaUsuarios = document.getElementById("lista-usuarios");
const tarjetaDetalle = document.getElementById("tarjeta-detalle-usuario");
const detalleNombre = document.getElementById("detalle-nombre");
const detalleSubtitulo = document.getElementById("detalle-subtitulo");
const contenidoTab = document.getElementById("contenido-tab");
const tabsUsuario = document.getElementById("tabs-usuario");

async function cargarUsuarios() {
  try {
    estadoUsuarios.textContent = "Cargando usuarios...";
    const respuesta = await fetch(`${API_URL}/users`);
    usuarios = await respuesta.json();

    estadoUsuarios.textContent = "Usuarios cargados.";
    renderizarUsuarios();

    if (usuarios.length > 0) {
      seleccionarUsuario(usuarios[0]);
    }
  } catch (error) {
    estadoUsuarios.textContent = "Error al cargar usuarios.";
    console.error(error);
  }
}

function renderizarUsuarios() {
  listaUsuarios.innerHTML = "";

  usuarios.forEach((usuario) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = `list-group-item list-group-item-action py-2 ${
      usuarioSeleccionado && usuarioSeleccionado.id === usuario.id ? "active" : ""
    }`;
    item.textContent = usuario.name;
    item.addEventListener("click", () => seleccionarUsuario(usuario));
    listaUsuarios.appendChild(item);
  });
}

function seleccionarUsuario(usuario) {
  usuarioSeleccionado = usuario;
  renderizarUsuarios();

  tarjetaDetalle.classList.remove("d-none");
  detalleNombre.textContent = usuario.name;
  detalleSubtitulo.textContent = `@${usuario.username} • ${usuario.email}`;

  cargarContenidoTab(tabActual);
}

tabsUsuario.querySelectorAll("button").forEach((boton) => {
  boton.addEventListener("click", () => {
    tabActual = boton.dataset.tab;

    tabsUsuario.querySelectorAll("button").forEach((btn) => {
      btn.className =
        btn.dataset.tab === tabActual
          ? "btn btn-primary btn-sm px-3"
          : "btn btn-link text-decoration-none text-secondary btn-sm";
    });

    cargarContenidoTab(tabActual);
  });
});

async function cargarContenidoTab(tab) {
  if (!usuarioSeleccionado) return;

  if (tab === "datos") {
    const { id, name, username, email, phone, website, address, company } = usuarioSeleccionado;
    contenidoTab.innerHTML = `
      <h6 class="text-uppercase text-muted small fw-bold mb-3">CONTACTO</h6>
      <div class="mb-2"><div class="text-muted small">ID</div><div class="fw-semibold">${id}</div></div>
      <div class="mb-2"><div class="text-muted small">Nombre</div><div class="fw-semibold">${name}</div></div>
      <div class="mb-2"><div class="text-muted small">Username</div><div class="fw-semibold">${username}</div></div>
      <div class="mb-2"><div class="text-muted small">Email</div><div class="fw-semibold">${email}</div></div>
      <div class="mb-2"><div class="text-muted small">Teléfono</div><div class="fw-semibold">${phone}</div></div>
      <div class="mb-3"><div class="text-muted small">Website</div><div class="fw-semibold">${website}</div></div>

      <h6 class="text-uppercase text-muted small fw-bold mt-4 mb-3">DIRECCIÓN</h6>
      <div class="mb-2"><div class="text-muted small">Calle</div><div class="fw-semibold">${address.street}</div></div>
      <div class="mb-2"><div class="text-muted small">Suite</div><div class="fw-semibold">${address.suite}</div></div>
      <div class="mb-2"><div class="text-muted small">Ciudad</div><div class="fw-semibold">${address.city}</div></div>
      <div class="mb-2"><div class="text-muted small">Código postal</div><div class="fw-semibold">${address.zipcode}</div></div>
      <div class="mb-3"><div class="text-muted small">Coordenadas</div><div class="fw-semibold">Lat: ${address.geo.lat}, Lng: ${address.geo.lng}</div></div>

      <h6 class="text-uppercase text-muted small fw-bold mt-4 mb-3">COMPAÑÍA</h6>
      <div class="mb-2"><div class="text-muted small">Nombre</div><div class="fw-semibold">${company.name}</div></div>
      <div class="mb-2"><div class="text-muted small">Frase</div><div class="fw-semibold">${company.catchPhrase}</div></div>
      <div class="mb-0"><div class="text-muted small">Negocio</div><div class="fw-semibold">${company.bs}</div></div>
    `;
    return;
  }

  contenidoTab.innerHTML = `<div class="text-center text-muted py-3">Cargando ${tab}...</div>`;

  try {
    const res = await fetch(`${API_URL}/users/${usuarioSeleccionado.id}/${tab}`);
    const datos = await res.json();

    if (tab === "posts") {
      contenidoTab.innerHTML = datos
        .map(
          (post) => `
          <div class="border-bottom pb-2 mb-3">
            <div class="fw-bold text-capitalize mb-1">${post.title}</div>
            <p class="text-muted small mb-0">${post.body}</p>
          </div>`
        )
        .join("");
    } else if (tab === "albums") {
      contenidoTab.innerHTML = `
        <ul class="list-group list-group-flush">
          ${datos
            .map(
              (album) => `
              <li class="list-group-item px-0">
                <div class="d-flex justify-content-between align-items-center gap-2">
                  <span class="text-capitalize">
                    <i class="bi bi-images text-primary me-2"></i>${album.title}
                  </span>
                  <button type="button" class="btn btn-outline-primary btn-sm text-nowrap" data-album-id="${album.id}">
                    Ver fotos
                  </button>
                </div>
                <div id="fotos-album-${album.id}" class="row g-2 mt-2 d-none"></div>
              </li>`
            )
            .join("")}
        </ul>`;
    } else if (tab === "todos") {
      contenidoTab.innerHTML = `
        <ul class="list-group list-group-flush">
          ${datos
            .map(
              (todo) => `
              <li class="list-group-item px-0 d-flex justify-content-between align-items-center gap-2">
                <span class="small ${todo.completed ? "text-decoration-line-through text-muted" : ""}">
                  ${todo.title}
                </span>
                <span class="badge ${todo.completed ? "bg-success" : "bg-warning text-dark"}">
                  ${todo.completed ? "Completada" : "Pendiente"}
                </span>
              </li>`
            )
            .join("")}
        </ul>`;
    }
  } catch (error) {
    contenidoTab.innerHTML = `<div class="text-danger small">Error al cargar ${tab}.</div>`;
  }
}

// Cargar y mostrar las imágenes de un álbum al hacer clic en "Ver fotos"
contenidoTab.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-album-id]");
  if (!btn) return;

  const albumId = btn.dataset.albumId;
  const contenedorFotos = document.getElementById(`fotos-album-${albumId}`);

  if (!contenedorFotos.classList.contains("d-none")) {
    contenedorFotos.classList.add("d-none");
    btn.textContent = "Ver fotos";
    return;
  }

  if (contenedorFotos.dataset.cargado === "true") {
    contenedorFotos.classList.remove("d-none");
    btn.textContent = "Ocultar fotos";
    return;
  }

  btn.disabled = true;
  btn.textContent = "Cargando...";

  try {
    const res = await fetch(`${API_URL}/albums/${albumId}/photos`);
    const fotos = await res.json();

    contenedorFotos.innerHTML = fotos
      .slice(0, 12) // Muestra las primeras 12 fotos de las 50 del álbum
      .map((foto) => {
        const colorHex = (foto.thumbnailUrl || "").split("/").pop() || "0d6efd";
        const respaldoImg = `https://placehold.co/300x300/${colorHex}/ffffff?text=Foto+${foto.id}`;

        return `
          <div class="col-6 col-sm-4">
            <div class="card h-100 border-0 bg-light">
              <img src="${foto.thumbnailUrl}" class="card-img-top" alt="${foto.title}" loading="lazy"
                onerror="this.onerror=null;this.src='${respaldoImg}';" />
              <div class="card-body p-2">
                <p class="card-text small text-muted text-truncate mb-0" title="${foto.title}">
                  ${foto.title}
                </p>
              </div>
            </div>
          </div>`;
      })
      .join("");

    contenedorFotos.dataset.cargado = "true";
    contenedorFotos.classList.remove("d-none");
    btn.textContent = "Ocultar fotos";
  } catch (error) {
    contenedorFotos.innerHTML = `<div class="col-12 text-danger small">Error al cargar las fotos.</div>`;
    contenedorFotos.classList.remove("d-none");
    btn.textContent = "Reintentar";
  } finally {
    btn.disabled = false;
  }
});

document.addEventListener("DOMContentLoaded", cargarUsuarios);