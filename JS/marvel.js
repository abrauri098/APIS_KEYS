const MARVEL_API = "https://cdn.jsdelivr.net/gh/akabab/superhero-api@0.3.0/api/all.json";
const POR_PAGINA = 12;

let personajesMarvel = [];
let filtrados = [];
let paginaActual = 1;

const inputBuscar = document.getElementById("input-buscar-marvel");
const selectAlineacion = document.getElementById("select-alineacion-marvel");
const btnRandom = document.getElementById("btn-random-marvel");
const estadoMarvel = document.getElementById("estado-marvel");
const infoPagina = document.getElementById("info-pagina-marvel");
const alertaMarvel = document.getElementById("alerta-marvel");
const contenedor = document.getElementById("contenedor-marvel");
const btnPrev = document.getElementById("btn-prev-marvel");
const btnNext = document.getElementById("btn-next-marvel");

const modalElemento = new bootstrap.Modal(document.getElementById("modal-marvel"));
const modalTitulo = document.getElementById("modal-marvel-titulo");
const modalCuerpo = document.getElementById("modal-marvel-cuerpo");

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

function badgeAlineacion(alignment) {
  const mapa = {
    good: { clase: "bg-success", texto: "Héroe" },
    bad: { clase: "bg-danger", texto: "Villano" },
    neutral: { clase: "bg-secondary", texto: "Neutral" },
  };
  return mapa[alignment] || { clase: "bg-dark", texto: alignment || "Desconocido" };
}

async function cargarMarvel() {
  alertaMarvel.classList.add("d-none");
  estadoMarvel.textContent = "Cargando catálogo de Marvel...";
  contenedor.innerHTML = `
    <div class="col-12 text-center py-4">
      <div class="spinner-border text-danger" role="status"></div>
    </div>`;

  try {
    const res = await fetch(MARVEL_API);
    if (!res.ok) throw new Error(`Error al consultar la API (HTTP ${res.status}).`);
    const todos = await res.json();

    personajesMarvel = todos.filter(
      (hero) => (hero.biography?.publisher || "").toLowerCase().includes("marvel")
    );

    aplicarFiltros();
  } catch (error) {
    contenedor.innerHTML = "";
    alertaMarvel.textContent = error.message;
    alertaMarvel.classList.remove("d-none");
    estadoMarvel.textContent = "Error al cargar.";
  }
}

function aplicarFiltros() {
  const q = inputBuscar.value.trim().toLowerCase();
  const alineacion = selectAlineacion.value;

  filtrados = personajesMarvel.filter((p) => {
    const coincideAlineacion = !alineacion || p.biography?.alignment === alineacion;
    if (!coincideAlineacion) return false;
    if (!q) return true;

    const aliases = Array.isArray(p.biography?.aliases) ? p.biography.aliases.join(" ") : "";
    return (
      (p.name || "").toLowerCase().includes(q) ||
      (p.biography?.fullName || "").toLowerCase().includes(q) ||
      aliases.toLowerCase().includes(q)
    );
  });

  paginaActual = 1;
  renderizarPagina();
}

function renderizarPagina() {
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  if (paginaActual > totalPaginas) paginaActual = totalPaginas;

  const inicio = (paginaActual - 1) * POR_PAGINA;
  const visibles = filtrados.slice(inicio, inicio + POR_PAGINA);

  estadoMarvel.textContent = `${filtrados.length} personajes de Marvel encontrados.`;
  infoPagina.textContent = `Página ${paginaActual} de ${totalPaginas}`;
  btnPrev.disabled = paginaActual <= 1;
  btnNext.disabled = paginaActual >= totalPaginas;

  if (visibles.length === 0) {
    contenedor.innerHTML = `<div class="col-12 text-center text-muted py-4">No se encontraron personajes con ese criterio.</div>`;
    return;
  }

  contenedor.innerHTML = visibles
    .map((p) => {
      const badge = badgeAlineacion(p.biography?.alignment);
      const nombreReal = p.biography?.fullName || "Identidad secreta";
      return `
        <div class="col-12 col-sm-6 col-md-4">
          <div class="card h-100 border-0 shadow-sm">
            <img src="${escaparHtml(p.images?.md || p.images?.sm)}" class="card-img-top object-fit-cover"
              style="height: 250px;" alt="${escaparHtml(p.name)}" loading="lazy" />
            <div class="card-body d-flex flex-column">
              <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                <h6 class="fw-bold mb-0">${escaparHtml(p.name)}</h6>
                <span class="badge ${badge.clase}">${badge.texto}</span>
              </div>
              <p class="text-muted small mb-2">${escaparHtml(nombreReal)}</p>
              <div class="small text-muted mb-3">
                Poder: <strong>${p.powerstats?.power ?? 0}</strong> • Fuerza: <strong>${p.powerstats?.strength ?? 0}</strong>
              </div>
              <button type="button" class="btn btn-outline-danger btn-sm mt-auto" data-hero-id="${p.id}">
                Ver ficha completa
              </button>
            </div>
          </div>
        </div>`;
    })
    .join("");
}

function barraStat(etiqueta, valor, colorClase) {
  const val = Number(valor) || 0;
  return `
    <div class="mb-2">
      <div class="d-flex justify-content-between small mb-1">
        <span>${etiqueta}</span>
        <span class="fw-bold">${val}/100</span>
      </div>
      <div class="progress" style="height: 7px;">
        <div class="progress-bar ${colorClase}" role="progressbar" style="width: ${val}%;"></div>
      </div>
    </div>`;
}

function mostrarDetalle(hero) {
  const badge = badgeAlineacion(hero.biography?.alignment);
  const stats = hero.powerstats || {};
  const bio = hero.biography || {};
  const app = hero.appearance || {};

  modalTitulo.textContent = hero.name;
  modalCuerpo.innerHTML = `
    <div class="row g-3">
      <div class="col-12 col-md-5 text-center">
        <img src="${escaparHtml(hero.images?.lg || hero.images?.md)}" alt="${escaparHtml(hero.name)}"
          class="img-fluid rounded shadow-sm mb-2" />
        <div class="d-flex justify-content-center gap-2">
          <span class="badge ${badge.clase}">${badge.texto}</span>
          <span class="badge bg-dark">${escaparHtml(bio.publisher || "Marvel Comics")}</span>
        </div>
      </div>
      <div class="col-12 col-md-7">
        <h6 class="fw-bold text-danger mb-2">Estadísticas de Poder</h6>
        ${barraStat("Inteligencia", stats.intelligence, "bg-info")}
        ${barraStat("Fuerza", stats.strength, "bg-danger")}
        ${barraStat("Velocidad", stats.speed, "bg-warning")}
        ${barraStat("Resistencia", stats.durability, "bg-success")}
        ${barraStat("Poder", stats.power, "bg-primary")}
        ${barraStat("Combate", stats.combat, "bg-dark")}
      </div>
    </div>
    <hr />
    <ul class="list-group list-group-flush small">
      <li class="list-group-item px-0 d-flex justify-content-between gap-2">
        <span class="text-muted">Nombre real</span>
        <span class="fw-semibold text-end">${escaparHtml(bio.fullName || "Desconocido")}</span>
      </li>
      <li class="list-group-item px-0 d-flex justify-content-between gap-2">
        <span class="text-muted">Primera aparición</span>
        <span class="fw-semibold text-end">${escaparHtml(bio.firstAppearance || "N/A")}</span>
      </li>
      <li class="list-group-item px-0 d-flex justify-content-between gap-2">
        <span class="text-muted">Raza / Género</span>
        <span class="fw-semibold text-end">${escaparHtml(app.race || "N/A")} • ${escaparHtml(app.gender || "N/A")}</span>
      </li>
      <li class="list-group-item px-0 d-flex justify-content-between gap-2">
        <span class="text-muted">Altura / Peso</span>
        <span class="fw-semibold text-end">${escaparHtml(app.height?.[1] || "-")} / ${escaparHtml(app.weight?.[1] || "-")}</span>
      </li>
      <li class="list-group-item px-0">
        <div class="text-muted mb-1">Afiliaciones</div>
        <div class="fw-semibold">${escaparHtml(hero.connections?.groupAffiliation || "Ninguna")}</div>
      </li>
    </ul>`;
  modalElemento.show();
}

contenedor.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-hero-id]");
  if (!btn) return;
  const hero = personajesMarvel.find((p) => p.id === Number(btn.dataset.heroId));
  if (hero) mostrarDetalle(hero);
});

inputBuscar.addEventListener("input", aplicarFiltros);
selectAlineacion.addEventListener("change", aplicarFiltros);

btnPrev.addEventListener("click", () => {
  if (paginaActual > 1) {
    paginaActual -= 1;
    renderizarPagina();
  }
});

btnNext.addEventListener("click", () => {
  const totalPaginas = Math.ceil(filtrados.length / POR_PAGINA);
  if (paginaActual < totalPaginas) {
    paginaActual += 1;
    renderizarPagina();
  }
});

btnRandom.addEventListener("click", () => {
  if (personajesMarvel.length === 0) return;
  const elegido = personajesMarvel[Math.floor(Math.random() * personajesMarvel.length)];
  mostrarDetalle(elegido);
});

document.addEventListener("DOMContentLoaded", cargarMarvel);
