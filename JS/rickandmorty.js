const RM_API = "https://rickandmortyapi.com/api";

let tabActual = "character";
let paginaActual = 1;
let totalPaginas = 1;
let cacheItems = [];

const tabsRm = document.getElementById("tabs-rm");
const formBuscar = document.getElementById("form-buscar-rm");
const inputNombre = document.getElementById("input-nombre-rm");
const selectEstado = document.getElementById("select-estado-rm");
const grupoEstado = document.getElementById("grupo-estado-rm");
const estadoTexto = document.getElementById("estado-rm");
const infoPagina = document.getElementById("info-pagina-rm");
const alertaRm = document.getElementById("alerta-rm");
const contenedor = document.getElementById("contenedor-rm");
const btnPrev = document.getElementById("btn-prev-rm");
const btnNext = document.getElementById("btn-next-rm");
const modalElemento = new bootstrap.Modal(document.getElementById("modal-rm"));
const modalTitulo = document.getElementById("modal-rm-titulo");
const modalCuerpo = document.getElementById("modal-rm-cuerpo");

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

function badgeEstado(status) {
  const mapa = {
    Alive: { clase: "bg-success", texto: "Vivo" },
    Dead: { clase: "bg-danger", texto: "Muerto" },
    unknown: { clase: "bg-secondary", texto: "Desconocido" },
  };
  return mapa[status] || { clase: "bg-secondary", texto: status || "Desconocido" };
}

function construirUrl() {
  const params = new URLSearchParams({ page: paginaActual });
  const nombre = inputNombre.value.trim();
  if (nombre) params.set("name", nombre);
  if (tabActual === "character" && selectEstado.value) {
    params.set("status", selectEstado.value);
  }
  return `${RM_API}/${tabActual}?${params.toString()}`;
}

async function cargarDatos() {
  alertaRm.classList.add("d-none");
  estadoTexto.textContent = "Cargando datos...";
  contenedor.innerHTML = `
    <div class="col-12 text-center py-4">
      <div class="spinner-border text-primary" role="status"></div>
    </div>`;

  try {
    const res = await fetch(construirUrl());

    if (res.status === 404) {
      cacheItems = [];
      totalPaginas = 1;
      actualizarPaginacion();
      contenedor.innerHTML = "";
      alertaRm.textContent = "No se encontraron resultados con esa búsqueda.";
      alertaRm.classList.remove("d-none");
      estadoTexto.textContent = "Sin resultados.";
      return;
    }

    if (!res.ok) {
      throw new Error(`Error al consultar la API (HTTP ${res.status}).`);
    }

    const data = await res.json();
    cacheItems = data.results || [];
    totalPaginas = data.info?.pages || 1;
    const totalRegistros = data.info?.count || cacheItems.length;

    estadoTexto.textContent = `${totalRegistros} resultados encontrados.`;
    actualizarPaginacion();
    renderizar();
  } catch (error) {
    contenedor.innerHTML = "";
    alertaRm.textContent = error.message;
    alertaRm.classList.remove("d-none");
    estadoTexto.textContent = "Error de conexión.";
  }
}

function actualizarPaginacion() {
  infoPagina.textContent = `Página ${paginaActual} de ${totalPaginas}`;
  btnPrev.disabled = paginaActual <= 1;
  btnNext.disabled = paginaActual >= totalPaginas;
}

function renderizar() {
  if (tabActual === "character") {
    contenedor.innerHTML = cacheItems
      .map((item, idx) => {
        const badge = badgeEstado(item.status);
        return `
          <div class="col-12 col-sm-6 col-md-4">
            <div class="card h-100 border-0 shadow-sm">
              <img src="${escaparHtml(item.image)}" class="card-img-top" alt="${escaparHtml(item.name)}" loading="lazy" />
              <div class="card-body d-flex flex-column">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                  <h6 class="fw-bold mb-0">${escaparHtml(item.name)}</h6>
                  <span class="badge ${badge.clase}">${badge.texto}</span>
                </div>
                <p class="text-muted small mb-2">${escaparHtml(item.species)} • ${escaparHtml(item.gender)}</p>
                <div class="small text-muted mb-3">
                  <strong>Origen:</strong> ${escaparHtml(item.origin?.name || "Desconocido")}
                </div>
                <button type="button" class="btn btn-outline-primary btn-sm mt-auto" data-idx="${idx}">
                  Ver detalle
                </button>
              </div>
            </div>
          </div>`;
      })
      .join("");
    return;
  }

  if (tabActual === "location") {
    contenedor.innerHTML = cacheItems
      .map(
        (loc) => `
        <div class="col-12 col-md-6">
          <div class="card h-100 border-0 shadow-sm">
            <div class="card-body">
              <span class="badge bg-primary mb-2">${escaparHtml(loc.type || "Ubicación")}</span>
              <h6 class="fw-bold mb-1">${escaparHtml(loc.name)}</h6>
              <p class="text-muted small mb-1"><strong>Dimensión:</strong> ${escaparHtml(loc.dimension || "Desconocida")}</p>
              <p class="text-muted small mb-0"><strong>Residentes:</strong> ${loc.residents ? loc.residents.length : 0}</p>
            </div>
          </div>
        </div>`
      )
      .join("");
    return;
  }

  contenedor.innerHTML = cacheItems
    .map(
      (ep) => `
      <div class="col-12 col-md-6">
        <div class="card h-100 border-0 shadow-sm">
          <div class="card-body">
            <span class="badge bg-dark mb-2">${escaparHtml(ep.episode)}</span>
            <h6 class="fw-bold mb-1">${escaparHtml(ep.name)}</h6>
            <p class="text-muted small mb-1"><strong>Estreno:</strong> ${escaparHtml(ep.air_date)}</p>
            <p class="text-muted small mb-0"><strong>Personajes:</strong> ${ep.characters ? ep.characters.length : 0}</p>
          </div>
        </div>
      </div>`
    )
    .join("");
}

function mostrarDetallePersonaje(personaje) {
  const badge = badgeEstado(personaje.status);
  modalTitulo.textContent = personaje.name;
  modalCuerpo.innerHTML = `
    <div class="text-center mb-3">
      <img src="${escaparHtml(personaje.image)}" alt="${escaparHtml(personaje.name)}" class="rounded shadow-sm img-fluid" style="max-height: 240px;" />
    </div>
    <ul class="list-group list-group-flush small">
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Estado</span>
        <span class="badge ${badge.clase}">${badge.texto} (${escaparHtml(personaje.status)})</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Especie / Tipo</span>
        <span class="fw-semibold">${escaparHtml(personaje.species)}${personaje.type ? ` (${escaparHtml(personaje.type)})` : ""}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Género</span>
        <span class="fw-semibold">${escaparHtml(personaje.gender)}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Origen</span>
        <span class="fw-semibold text-end">${escaparHtml(personaje.origin?.name)}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Última ubicación</span>
        <span class="fw-semibold text-end">${escaparHtml(personaje.location?.name)}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Apariciones</span>
        <span class="fw-semibold">${personaje.episode ? personaje.episode.length : 0} episodios</span>
      </li>
    </ul>`;
  modalElemento.show();
}

contenedor.addEventListener("click", (e) => {
  const boton = e.target.closest("button[data-idx]");
  if (!boton) return;
  const personaje = cacheItems[Number(boton.dataset.idx)];
  if (personaje) mostrarDetallePersonaje(personaje);
});

tabsRm.querySelectorAll("button").forEach((btn) => {
  btn.addEventListener("click", () => {
    tabActual = btn.dataset.tab;
    paginaActual = 1;
    inputNombre.value = "";

    tabsRm.querySelectorAll("button").forEach((b) => {
      b.className = b.dataset.tab === tabActual ? "btn btn-primary" : "btn btn-outline-primary";
    });

    grupoEstado.classList.toggle("d-none", tabActual !== "character");
    cargarDatos();
  });
});

formBuscar.addEventListener("submit", (e) => {
  e.preventDefault();
  paginaActual = 1;
  cargarDatos();
});

selectEstado.addEventListener("change", () => {
  paginaActual = 1;
  cargarDatos();
});

btnPrev.addEventListener("click", () => {
  if (paginaActual > 1) {
    paginaActual -= 1;
    cargarDatos();
  }
});

btnNext.addEventListener("click", () => {
  if (paginaActual < totalPaginas) {
    paginaActual += 1;
    cargarDatos();
  }
});

document.addEventListener("DOMContentLoaded", cargarDatos);
