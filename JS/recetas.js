const MEAL_API = "https://www.themealdb.com/api/json/v1/1";

const formBuscar = document.getElementById("form-buscar-receta");
const inputBuscar = document.getElementById("input-buscar-receta");
const selectCategoria = document.getElementById("select-categoria-receta");
const selectArea = document.getElementById("select-area-receta");
const btnRandom = document.getElementById("btn-random-receta");
const estadoRecetas = document.getElementById("estado-recetas");
const alertaRecetas = document.getElementById("alerta-recetas");
const contenedor = document.getElementById("contenedor-recetas");

const modalElemento = new bootstrap.Modal(document.getElementById("modal-receta"));
const modalTitulo = document.getElementById("modal-receta-titulo");
const modalCuerpo = document.getElementById("modal-receta-cuerpo");

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

function mostrarCargando() {
  alertaRecetas.classList.add("d-none");
  estadoRecetas.textContent = "Buscando recetas...";
  contenedor.innerHTML = `
    <div class="col-12 text-center py-4">
      <div class="spinner-border text-primary" role="status"></div>
    </div>`;
}

async function cargarFiltros() {
  try {
    const [resCat, resArea] = await Promise.all([
      fetch(`${MEAL_API}/categories.php`),
      fetch(`${MEAL_API}/list.php?a=list`),
    ]);

    if (resCat.ok) {
      const dataCat = await resCat.json();
      const cats = dataCat.categories || [];
      selectCategoria.innerHTML =
        `<option value="">Categoría: Todas</option>` +
        cats.map((c) => `<option value="${escaparHtml(c.strCategory)}">${escaparHtml(c.strCategory)}</option>`).join("");
    }

    if (resArea.ok) {
      const dataArea = await resArea.json();
      const areas = dataArea.meals || [];
      selectArea.innerHTML =
        `<option value="">Cocina / Región: Todas</option>` +
        areas.map((a) => `<option value="${escaparHtml(a.strArea)}">${escaparHtml(a.strArea)}</option>`).join("");
    }
  } catch (error) {
    console.error("Error cargando filtros:", error);
  }
}

async function consultarRecetas(endpoint) {
  mostrarCargando();
  try {
    const res = await fetch(`${MEAL_API}/${endpoint}`);
    if (!res.ok) throw new Error(`Error al consultar recetas (HTTP ${res.status}).`);
    const data = await res.json();
    const recetas = data.meals || [];

    if (recetas.length === 0) {
      contenedor.innerHTML = "";
      alertaRecetas.textContent = "No se encontraron recetas con esa búsqueda.";
      alertaRecetas.classList.remove("d-none");
      estadoRecetas.textContent = "0 recetas encontradas.";
      return;
    }

    estadoRecetas.textContent = `${recetas.length} recetas encontradas.`;
    renderizarRecetas(recetas);
  } catch (error) {
    contenedor.innerHTML = "";
    alertaRecetas.textContent = error.message;
    alertaRecetas.classList.remove("d-none");
    estadoRecetas.textContent = "Error al cargar.";
  }
}

function renderizarRecetas(recetas) {
  contenedor.innerHTML = recetas
    .map(
      (meal) => `
      <div class="col-12 col-sm-6 col-md-4">
        <div class="card h-100 border-0 shadow-sm">
          <img src="${escaparHtml(meal.strMealThumb)}" class="card-img-top object-fit-cover" style="height: 190px;"
            alt="${escaparHtml(meal.strMeal)}" loading="lazy" />
          <div class="card-body d-flex flex-column">
            <h6 class="fw-bold mb-2">${escaparHtml(meal.strMeal)}</h6>
            <div class="mb-3 d-flex flex-wrap gap-1">
              ${meal.strCategory ? `<span class="badge bg-primary">${escaparHtml(meal.strCategory)}</span>` : ""}
              ${meal.strArea ? `<span class="badge bg-secondary">${escaparHtml(meal.strArea)}</span>` : ""}
            </div>
            <button type="button" class="btn btn-outline-primary btn-sm mt-auto" data-meal-id="${escaparHtml(meal.idMeal)}">
              Ver receta completa
            </button>
          </div>
        </div>
      </div>`
    )
    .join("");
}

function extraerIngredientes(meal) {
  const lista = [];
  for (let i = 1; i <= 20; i += 1) {
    const ing = meal[`strIngredient${i}`]?.trim();
    const med = meal[`strMeasure${i}`]?.trim();
    if (ing) {
      lista.push(med ? `${med} — ${ing}` : ing);
    }
  }
  return lista;
}

async function abrirDetalleReceta(idMeal, mealDirecto = null) {
  modalTitulo.textContent = "Cargando receta...";
  modalCuerpo.innerHTML = `
    <div class="text-center py-4">
      <div class="spinner-border text-primary" role="status"></div>
    </div>`;
  modalElemento.show();

  try {
    let meal = mealDirecto;
    if (!meal) {
      const res = await fetch(`${MEAL_API}/lookup.php?i=${encodeURIComponent(idMeal)}`);
      if (!res.ok) throw new Error("No se pudo cargar el detalle de la receta.");
      const data = await res.json();
      meal = data.meals?.[0];
    }

    if (!meal) throw new Error("Receta no encontrada.");

    const ingredientes = extraerIngredientes(meal);
    const youtubeSeguro =
      meal.strYoutube && meal.strYoutube.startsWith("https://") ? meal.strYoutube : "";

    modalTitulo.textContent = meal.strMeal;
    modalCuerpo.innerHTML = `
      <div class="row g-3 mb-3">
        <div class="col-12 col-md-5">
          <img src="${escaparHtml(meal.strMealThumb)}" alt="${escaparHtml(meal.strMeal)}" class="img-fluid rounded shadow-sm w-100" />
          <div class="mt-2 d-flex flex-wrap gap-1">
            ${meal.strCategory ? `<span class="badge bg-primary">${escaparHtml(meal.strCategory)}</span>` : ""}
            ${meal.strArea ? `<span class="badge bg-secondary">${escaparHtml(meal.strArea)}</span>` : ""}
          </div>
          ${
            youtubeSeguro
              ? `<a href="${escaparHtml(youtubeSeguro)}" target="_blank" rel="noopener noreferrer" class="btn btn-danger btn-sm w-100 mt-2">
                   <i class="bi bi-youtube me-1"></i>Ver video en YouTube
                 </a>`
              : ""
          }
        </div>
        <div class="col-12 col-md-7">
          <h6 class="fw-bold text-primary mb-2">Ingredientes (${ingredientes.length})</h6>
          <ul class="list-group list-group-flush small">
            ${ingredientes.map((item) => `<li class="list-group-item px-0 py-1">${escaparHtml(item)}</li>`).join("")}
          </ul>
        </div>
      </div>
      <h6 class="fw-bold text-primary mb-2">Instrucciones</h6>
      <p class="small text-muted mb-0" style="white-space: pre-line;">${escaparHtml(meal.strInstructions)}</p>
    `;
  } catch (error) {
    modalCuerpo.innerHTML = `<div class="alert alert-danger small mb-0">${escaparHtml(error.message)}</div>`;
  }
}

async function cargarRecetaAleatoria() {
  try {
    const res = await fetch(`${MEAL_API}/random.php`);
    if (!res.ok) throw new Error("No se pudo obtener una receta aleatoria.");
    const data = await res.json();
    const meal = data.meals?.[0];
    if (meal) {
      abrirDetalleReceta(meal.idMeal, meal);
    }
  } catch (error) {
    alertaRecetas.textContent = error.message;
    alertaRecetas.classList.remove("d-none");
  }
}

contenedor.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-meal-id]");
  if (!btn) return;
  abrirDetalleReceta(btn.dataset.mealId);
});

formBuscar.addEventListener("submit", (e) => {
  e.preventDefault();
  selectCategoria.value = "";
  selectArea.value = "";
  const texto = inputBuscar.value.trim();
  consultarRecetas(`search.php?s=${encodeURIComponent(texto)}`);
});

selectCategoria.addEventListener("change", () => {
  const cat = selectCategoria.value;
  selectArea.value = "";
  inputBuscar.value = "";
  if (cat) {
    consultarRecetas(`filter.php?c=${encodeURIComponent(cat)}`);
  } else {
    consultarRecetas("search.php?s=");
  }
});

selectArea.addEventListener("change", () => {
  const area = selectArea.value;
  selectCategoria.value = "";
  inputBuscar.value = "";
  if (area) {
    consultarRecetas(`filter.php?a=${encodeURIComponent(area)}`);
  } else {
    consultarRecetas("search.php?s=");
  }
});

btnRandom.addEventListener("click", cargarRecetaAleatoria);

document.addEventListener("DOMContentLoaded", () => {
  cargarFiltros();
  consultarRecetas("search.php?s=");
});
