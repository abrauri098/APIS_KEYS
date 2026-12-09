const POKE_API = "https://pokeapi.co/api/v2";
const LIMITE_PAGINA = 18;
const MAX_POKEMON_RANDOM = 1025;

const TIPOS_ES = {
  normal: { nombre: "Normal", color: "#A8A77A" },
  fire: { nombre: "Fuego", color: "#EE8130" },
  water: { nombre: "Agua", color: "#6390F0" },
  electric: { nombre: "Eléctrico", color: "#F7D02C" },
  grass: { nombre: "Planta", color: "#7AC74C" },
  ice: { nombre: "Hielo", color: "#96D9D6" },
  fighting: { nombre: "Lucha", color: "#C22E28" },
  poison: { nombre: "Veneno", color: "#A33EA1" },
  ground: { nombre: "Tierra", color: "#E2BF65" },
  flying: { nombre: "Volador", color: "#A98FF3" },
  psychic: { nombre: "Psíquico", color: "#F95587" },
  bug: { nombre: "Bicho", color: "#A6B91A" },
  rock: { nombre: "Roca", color: "#B6A136" },
  ghost: { nombre: "Fantasma", color: "#735797" },
  dragon: { nombre: "Dragón", color: "#6F35FC" },
  dark: { nombre: "Siniestro", color: "#705746" },
  steel: { nombre: "Acero", color: "#B7B7CE" },
  fairy: { nombre: "Hada", color: "#D685AD" },
};

const STATS_ES = {
  hp: "PS",
  attack: "Ataque",
  defense: "Defensa",
  "special-attack": "Atq. Esp.",
  "special-defense": "Def. Esp.",
  speed: "Velocidad",
};

let offsetActual = 0;
let totalRegistros = 0;
let tipoSeleccionado = "";
let listaTipoActual = [];
const cachePokemon = new Map();

const formBuscar = document.getElementById("form-buscar-poke");
const inputBuscar = document.getElementById("input-buscar-poke");
const selectTipo = document.getElementById("select-tipo-poke");
const btnLimpiar = document.getElementById("btn-limpiar-poke");
const btnRandom = document.getElementById("btn-random-poke");
const estadoPoke = document.getElementById("estado-poke");
const infoPagina = document.getElementById("info-pagina-poke");
const alertaPoke = document.getElementById("alerta-poke");
const contenedor = document.getElementById("contenedor-poke");
const paginacionPoke = document.getElementById("paginacion-poke");
const btnPrev = document.getElementById("btn-prev-poke");
const btnNext = document.getElementById("btn-next-poke");

const modalElemento = new bootstrap.Modal(document.getElementById("modal-poke"));
const modalTitulo = document.getElementById("modal-poke-titulo");
const modalCuerpo = document.getElementById("modal-poke-cuerpo");

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

function formatearNumero(id) {
  return `#${String(id).padStart(4, "0")}`;
}

const POKEBALL_FALLBACK_SVG =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#f8f9fa" stroke="#343a40" stroke-width="6"/><path d="M5 50h90a45 45 0 0 0-90 0z" fill="#dc3545"/><line x1="5" y1="50" x2="95" y2="50" stroke="#343a40" stroke-width="6"/><circle cx="50" cy="50" r="13" fill="#ffffff" stroke="#343a40" stroke-width="6"/></svg>'
  );

function obtenerSprite(pokemon, shiny = false) {
  if (shiny) {
    return (
      pokemon.sprites?.other?.["official-artwork"]?.front_shiny ||
      pokemon.sprites?.front_shiny ||
      obtenerSprite(pokemon, false)
    );
  }
  return (
    pokemon.sprites?.other?.["official-artwork"]?.front_default ||
    pokemon.sprites?.front_default ||
    POKEBALL_FALLBACK_SVG
  );
}

function badgesTipos(types) {
  return (types || [])
    .map((t) => {
      const clave = t.type?.name || "";
      const info = TIPOS_ES[clave] || { nombre: clave, color: "#6c757d" };
      return `<span class="badge text-capitalize" style="background-color: ${info.color};">${escaparHtml(info.nombre)}</span>`;
    })
    .join(" ");
}

function mostrarCargando(mensaje = "Cargando Pokédex...") {
  alertaPoke.classList.add("d-none");
  estadoPoke.textContent = mensaje;
  contenedor.innerHTML = `
    <div class="col-12 text-center py-4">
      <div class="spinner-border text-primary" role="status"></div>
    </div>`;
}

async function obtenerDetallePokemon(nombreOId) {
  const clave = String(nombreOId).toLowerCase();
  if (cachePokemon.has(clave)) return cachePokemon.get(clave);

  const res = await fetch(`${POKE_API}/pokemon/${encodeURIComponent(clave)}`);
  if (!res.ok) {
    if (res.status === 404) throw new Error("No se encontró ese Pokémon.");
    throw new Error(`Error al consultar PokéAPI (HTTP ${res.status}).`);
  }
  const data = await res.json();
  cachePokemon.set(String(data.id), data);
  cachePokemon.set(data.name.toLowerCase(), data);
  return data;
}

function poblarSelectTipos() {
  selectTipo.innerHTML =
    `<option value="">Tipo: Todos</option>` +
    Object.entries(TIPOS_ES)
      .map(([clave, info]) => `<option value="${clave}">${info.nombre}</option>`)
      .join("");
}

async function cargarListaGeneral() {
  mostrarCargando();
  paginacionPoke.classList.remove("d-none");

  try {
    let urls = [];
    if (tipoSeleccionado) {
      if (listaTipoActual.length === 0) {
        const resTipo = await fetch(`${POKE_API}/type/${encodeURIComponent(tipoSeleccionado)}`);
        if (!resTipo.ok) throw new Error("No se pudo cargar ese tipo.");
        const dataTipo = await resTipo.json();
        listaTipoActual = (dataTipo.pokemon || []).map((p) => p.pokemon.name);
      }
      totalRegistros = listaTipoActual.length;
      urls = listaTipoActual.slice(offsetActual, offsetActual + LIMITE_PAGINA);
    } else {
      const res = await fetch(`${POKE_API}/pokemon?limit=${LIMITE_PAGINA}&offset=${offsetActual}`);
      if (!res.ok) throw new Error("No se pudo cargar la lista de Pokémon.");
      const data = await res.json();
      totalRegistros = data.count || 0;
      urls = (data.results || []).map((p) => p.name);
    }

    const pokemones = await Promise.all(urls.map((nombre) => obtenerDetallePokemon(nombre)));

    const totalPaginas = Math.max(1, Math.ceil(totalRegistros / LIMITE_PAGINA));
    const paginaActual = Math.floor(offsetActual / LIMITE_PAGINA) + 1;

    estadoPoke.textContent = tipoSeleccionado
      ? `${totalRegistros} Pokémon de tipo ${TIPOS_ES[tipoSeleccionado]?.nombre || tipoSeleccionado}.`
      : `${totalRegistros} Pokémon en la Pokédex.`;
    infoPagina.textContent = `Página ${paginaActual} de ${totalPaginas}`;
    btnPrev.disabled = offsetActual <= 0;
    btnNext.disabled = offsetActual + LIMITE_PAGINA >= totalRegistros;

    renderizarPokemones(pokemones);
  } catch (error) {
    contenedor.innerHTML = "";
    alertaPoke.textContent = error.message;
    alertaPoke.classList.remove("d-none");
    estadoPoke.textContent = "Error al cargar.";
  }
}

async function buscarPokemon(consulta) {
  mostrarCargando(`Buscando "${consulta}"...`);
  paginacionPoke.classList.add("d-none");
  infoPagina.textContent = "";

  try {
    const pokemon = await obtenerDetallePokemon(consulta.toLowerCase());
    estadoPoke.textContent = `Resultado para "${pokemon.name}"`;
    renderizarPokemones([pokemon]);
  } catch (error) {
    contenedor.innerHTML = "";
    alertaPoke.textContent = error.message;
    alertaPoke.classList.remove("d-none");
    estadoPoke.textContent = "Sin resultados.";
  }
}

function renderizarPokemones(lista) {
  contenedor.innerHTML = lista
    .map((p) => {
      const img = obtenerSprite(p);
      return `
        <div class="col-6 col-md-4">
          <div class="card h-100 border-0 shadow-sm text-center">
            <div class="bg-light rounded-top pt-3 px-3">
              <img src="${escaparHtml(img)}" alt="${escaparHtml(p.name)}" class="img-fluid"
                style="height: 130px; object-fit: contain;" loading="lazy" />
            </div>
            <div class="card-body d-flex flex-column">
              <span class="text-muted small fw-semibold">${formatearNumero(p.id)}</span>
              <h6 class="fw-bold text-capitalize mb-2">${escaparHtml(p.name)}</h6>
              <div class="mb-3">${badgesTipos(p.types)}</div>
              <button type="button" class="btn btn-outline-primary btn-sm mt-auto" data-poke-id="${p.id}">
                Ver ficha
              </button>
            </div>
          </div>
        </div>`;
    })
    .join("");
}

async function abrirDetallePokemon(id) {
  modalTitulo.textContent = "Cargando...";
  modalCuerpo.innerHTML = `
    <div class="text-center py-4">
      <div class="spinner-border text-primary" role="status"></div>
    </div>`;
  modalElemento.show();

  try {
    const p = await obtenerDetallePokemon(id);
    let generoEs = "Pokémon";
    let descripcionEs = "Sin descripción disponible.";

    if (p.species?.url) {
      try {
        const resEsp = await fetch(p.species.url);
        if (resEsp.ok) {
          const esp = await resEsp.json();
          const genus = esp.genera?.find((g) => g.language.name === "es") || esp.genera?.find((g) => g.language.name === "en");
          if (genus) generoEs = genus.genus;

          const flavor =
            esp.flavor_text_entries?.find((f) => f.language.name === "es") ||
            esp.flavor_text_entries?.find((f) => f.language.name === "en");
          if (flavor) {
            descripcionEs = flavor.flavor_text.replace(/[\n\f\u00ad]/g, " ");
          }
        }
      } catch {
        // Mantiene valores por defecto si species falla
      }
    }

    const normalUrl = obtenerSprite(p, false);
    const shinyUrl = obtenerSprite(p, true);
    const habilidades = (p.abilities || [])
      .map((a) => a.ability?.name.replace(/-/g, " "))
      .join(", ");

    modalTitulo.textContent = `${formatearNumero(p.id)} ${p.name}`;
    modalCuerpo.innerHTML = `
      <div class="text-center mb-3">
        <img id="img-detalle-poke" src="${escaparHtml(normalUrl)}" alt="${escaparHtml(p.name)}"
          class="img-fluid mb-2" style="max-height: 190px;" />
        <div class="d-flex justify-content-center gap-2 mb-2">
          <button type="button" id="btn-toggle-shiny" class="btn btn-outline-warning btn-sm text-dark fw-semibold">
            <i class="bi bi-stars me-1"></i>Ver Shiny
          </button>
          ${
            p.cries?.latest
              ? `<button type="button" id="btn-audio-poke" class="btn btn-outline-primary btn-sm">
                   <i class="bi bi-volume-up-fill me-1"></i>Grito
                 </button>`
              : ""
          }
        </div>
        <div class="text-muted small mb-1">${escaparHtml(generoEs)}</div>
        <div>${badgesTipos(p.types)}</div>
      </div>

      <p class="small text-muted bg-light rounded p-2 mb-3">${escaparHtml(descripcionEs)}</p>

      <div class="row g-2 text-center small mb-3">
        <div class="col-4">
          <div class="bg-light rounded p-2">
            <div class="text-muted">Altura</div>
            <div class="fw-bold">${(p.height / 10).toFixed(1)} m</div>
          </div>
        </div>
        <div class="col-4">
          <div class="bg-light rounded p-2">
            <div class="text-muted">Peso</div>
            <div class="fw-bold">${(p.weight / 10).toFixed(1)} kg</div>
          </div>
        </div>
        <div class="col-4">
          <div class="bg-light rounded p-2">
            <div class="text-muted">Exp. Base</div>
            <div class="fw-bold">${p.base_experience ?? "-"}</div>
          </div>
        </div>
      </div>

      <div class="small mb-3">
        <strong>Habilidades:</strong> <span class="text-capitalize">${escaparHtml(habilidades || "N/A")}</span>
      </div>

      <h6 class="fw-bold small text-uppercase text-muted mb-2">Estadísticas Base</h6>
      ${(p.stats || [])
        .map((st) => {
          const nombre = STATS_ES[st.stat.name] || st.stat.name;
          const pct = Math.min(100, Math.round((st.base_stat / 200) * 100));
          return `
            <div class="mb-2">
              <div class="d-flex justify-content-between small">
                <span>${escaparHtml(nombre)}</span>
                <span class="fw-bold">${st.base_stat}</span>
              </div>
              <div class="progress" style="height: 6px;">
                <div class="progress-bar bg-primary" style="width: ${pct}%;"></div>
              </div>
            </div>`;
        })
        .join("")}
    `;

    let esShiny = false;
    const btnShiny = document.getElementById("btn-toggle-shiny");
    const imgDetalle = document.getElementById("img-detalle-poke");
    btnShiny.addEventListener("click", () => {
      esShiny = !esShiny;
      imgDetalle.src = esShiny ? shinyUrl : normalUrl;
      btnShiny.innerHTML = esShiny
        ? `<i class="bi bi-stars me-1"></i>Ver Normal`
        : `<i class="bi bi-stars me-1"></i>Ver Shiny`;
    });

    const btnAudio = document.getElementById("btn-audio-poke");
    if (btnAudio && p.cries?.latest) {
      btnAudio.addEventListener("click", () => {
        const audio = new Audio(p.cries.latest);
        audio.volume = 0.35;
        audio.play().catch(() => {});
      });
    }
  } catch (error) {
    modalCuerpo.innerHTML = `<div class="alert alert-danger small mb-0">${escaparHtml(error.message)}</div>`;
  }
}

contenedor.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-poke-id]");
  if (!btn) return;
  abrirDetallePokemon(btn.dataset.pokeId);
});

formBuscar.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = inputBuscar.value.trim();
  if (!q) {
    cargarListaGeneral();
    return;
  }
  buscarPokemon(q);
});

selectTipo.addEventListener("change", () => {
  tipoSeleccionado = selectTipo.value;
  listaTipoActual = [];
  offsetActual = 0;
  inputBuscar.value = "";
  cargarListaGeneral();
});

btnLimpiar.addEventListener("click", () => {
  inputBuscar.value = "";
  selectTipo.value = "";
  tipoSeleccionado = "";
  listaTipoActual = [];
  offsetActual = 0;
  cargarListaGeneral();
});

btnRandom.addEventListener("click", () => {
  const randomId = Math.floor(Math.random() * MAX_POKEMON_RANDOM) + 1;
  abrirDetallePokemon(randomId);
});

btnPrev.addEventListener("click", () => {
  if (offsetActual >= LIMITE_PAGINA) {
    offsetActual -= LIMITE_PAGINA;
    cargarListaGeneral();
  }
});

btnNext.addEventListener("click", () => {
  if (offsetActual + LIMITE_PAGINA < totalRegistros) {
    offsetActual += LIMITE_PAGINA;
    cargarListaGeneral();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  poblarSelectTipos();
  cargarListaGeneral();
});
