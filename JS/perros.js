const DOG_API = "https://dog.ceo/api";

let listaRazas = [];

const inputFiltro = document.getElementById("input-filtro-raza");
const selectRaza = document.getElementById("select-raza-perro");
const btnAleatorios = document.getElementById("btn-aleatorios-perros");
const estadoPerros = document.getElementById("estado-perros");
const contadorPerros = document.getElementById("contador-perros");
const alertaPerros = document.getElementById("alerta-perros");
const contenedor = document.getElementById("contenedor-perros");

const modalElemento = new bootstrap.Modal(document.getElementById("modal-perro"));
const modalTitulo = document.getElementById("modal-perro-titulo");
const modalCuerpo = document.getElementById("modal-perro-cuerpo");

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

function capitalizar(texto) {
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : "";
}

function extraerRazaDesdeUrl(url) {
  const coincidencia = url.match(/\/breeds\/([^/]+)\//);
  if (!coincidencia) return "Perro";
  return coincidencia[1]
    .split("-")
    .map(capitalizar)
    .join(" ");
}

async function cargarRazas() {
  try {
    const res = await fetch(`${DOG_API}/breeds/list/all`);
    if (!res.ok) throw new Error("No se pudo obtener la lista de razas.");
    const data = await res.json();
    const mapa = data.message || {};

    listaRazas = [];
    Object.entries(mapa).forEach(([raza, subrazas]) => {
      if (Array.isArray(subrazas) && subrazas.length > 0) {
        subrazas.forEach((sub) => {
          listaRazas.push({
            valor: `${raza}/${sub}`,
            etiqueta: `${capitalizar(raza)} (${capitalizar(sub)})`,
          });
        });
      } else {
        listaRazas.push({
          valor: raza,
          etiqueta: capitalizar(raza),
        });
      }
    });

    poblarSelectRazas();
    contadorPerros.textContent = `${listaRazas.length} razas disponibles`;
  } catch (error) {
    alertaPerros.textContent = error.message;
    alertaPerros.classList.remove("d-none");
  }
}

function poblarSelectRazas(filtro = "") {
  const previo = selectRaza.value;
  const q = filtro.trim().toLowerCase();
  const filtradas = q
    ? listaRazas.filter((r) => r.etiqueta.toLowerCase().includes(q))
    : listaRazas;

  selectRaza.innerHTML =
    `<option value="">Todas las razas (aleatorias)</option>` +
    filtradas
      .map((r) => `<option value="${escaparHtml(r.valor)}">${escaparHtml(r.etiqueta)}</option>`)
      .join("");

  if (previo && filtradas.some((r) => r.valor === previo)) {
    selectRaza.value = previo;
  }
}

async function cargarFotos(razaSeleccionada = "") {
  alertaPerros.classList.add("d-none");
  estadoPerros.textContent = "Cargando fotos...";
  contenedor.innerHTML = `
    <div class="col-12 text-center py-4">
      <div class="spinner-border text-primary" role="status"></div>
    </div>`;

  const endpoint = razaSeleccionada
    ? `${DOG_API}/breed/${razaSeleccionada}/images/random/9`
    : `${DOG_API}/breeds/image/random/9`;

  try {
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error("No se pudieron cargar las imágenes.");
    const data = await res.json();
    const fotos = Array.isArray(data.message) ? data.message : [data.message];

    estadoPerros.textContent = razaSeleccionada
      ? `Mostrando fotos de: ${selectRaza.options[selectRaza.selectedIndex]?.text || razaSeleccionada}`
      : "Mostrando perros aleatorios.";

    renderizarGaleria(fotos);
  } catch (error) {
    contenedor.innerHTML = "";
    alertaPerros.textContent = error.message;
    alertaPerros.classList.remove("d-none");
    estadoPerros.textContent = "Error al cargar fotos.";
  }
}

function renderizarGaleria(fotos) {
  contenedor.innerHTML = fotos
    .map((url) => {
      const razaTexto = extraerRazaDesdeUrl(url);
      return `
        <div class="col-12 col-sm-6 col-md-4">
          <div class="card h-100 border-0 shadow-sm">
            <img src="${escaparHtml(url)}" class="card-img-top object-fit-cover" style="height: 230px; cursor: pointer;"
              alt="${escaparHtml(razaTexto)}" loading="lazy" data-dog-url="${escaparHtml(url)}" data-dog-breed="${escaparHtml(razaTexto)}" />
            <div class="card-body d-flex justify-content-between align-items-center py-2">
              <span class="fw-semibold small text-truncate">${escaparHtml(razaTexto)}</span>
              <button type="button" class="btn btn-outline-primary btn-sm"
                data-dog-url="${escaparHtml(url)}" data-dog-breed="${escaparHtml(razaTexto)}">
                Ampliar
              </button>
            </div>
          </div>
        </div>`;
    })
    .join("");
}

function abrirModalPerro(url, raza) {
  modalTitulo.textContent = raza;
  modalCuerpo.innerHTML = `
    <img src="${escaparHtml(url)}" alt="${escaparHtml(raza)}" class="img-fluid rounded shadow-sm mb-3" style="max-height: 420px;" />
    <div class="d-grid">
      <a href="${escaparHtml(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary btn-sm">
        <i class="bi bi-box-arrow-up-right me-1"></i>Abrir imagen original
      </a>
    </div>`;
  modalElemento.show();
}

contenedor.addEventListener("click", (e) => {
  const trigger = e.target.closest("[data-dog-url]");
  if (!trigger) return;
  abrirModalPerro(trigger.dataset.dogUrl, trigger.dataset.dogBreed);
});

inputFiltro.addEventListener("input", () => {
  poblarSelectRazas(inputFiltro.value);
});

selectRaza.addEventListener("change", () => {
  cargarFotos(selectRaza.value);
});

btnAleatorios.addEventListener("click", () => {
  cargarFotos(selectRaza.value);
});

document.addEventListener("DOMContentLoaded", async () => {
  await cargarRazas();
  cargarFotos();
});
