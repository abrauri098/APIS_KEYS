const BB_API = "https://api.mridul.tech/api/breaking-bad";
const BB_QUOTES_FALLBACK = "https://api.breakingbadquotes.xyz/v1/quotes/15";
const TVMAZE_SHOW_ID = 169; // ID oficial de Breaking Bad en TVmaze

const MUERTES_FALLBACK = [
  {
    death: "Emilio Koyama",
    season: 1,
    episode: 1,
    cause: "Envenenamiento con gas fosfina en la caravana",
    responsible: "Walter White",
    last_words: ""
  },
  {
    death: "Domingo 'Krazy-8' Molina",
    season: 1,
    episode: 3,
    cause: "Estrangulado con un candado de bicicleta en el sótano",
    responsible: "Walter White",
    last_words: "No lo hagas, Walter..."
  },
  {
    death: "Tuco Salamanca",
    season: 2,
    episode: 2,
    cause: "Disparo en la cabeza tras un enfrentamiento",
    responsible: "Hank Schrader",
    last_words: "¡Ven aquí!"
  },
  {
    death: "Jane Margolis",
    season: 2,
    episode: 12,
    cause: "Asfixia por sobredosis de heroína sin recibir auxilio",
    responsible: "Walter White (omisión)",
    last_words: ""
  },
  {
    death: "Gale Boetticher",
    season: 3,
    episode: 13,
    cause: "Disparo en su departamento",
    responsible: "Jesse Pinkman (por orden de Walter White)",
    last_words: "No tienes que hacer esto..."
  },
  {
    death: "Gustavo Fring",
    season: 4,
    episode: 13,
    cause: "Explosión provocada por una bomba en la silla de ruedas de Héctor Salamanca",
    responsible: "Walter White y Héctor Salamanca",
    last_words: "¡No!"
  },
  {
    death: "Mike Ehrmantraut",
    season: 5,
    episode: 7,
    cause: "Disparo junto al río tras una discusión",
    responsible: "Walter White",
    last_words: "Cállate y déjame morir en paz."
  },
  {
    death: "Hank Schrader",
    season: 5,
    episode: 14,
    cause: "Ejecutado en el desierto",
    responsible: "Jack Welker",
    last_words: "Haz lo que tengas que hacer."
  },
  {
    death: "Lydia Rodarte-Quayle",
    season: 5,
    episode: 16,
    cause: "Envenenamiento con ricina en su té de manzanilla",
    responsible: "Walter White",
    last_words: "Oh, Dios mío..."
  },
  {
    death: "Walter White",
    season: 5,
    episode: 16,
    cause: "Herida de bala perdida de su propia ametralladora automatizada",
    responsible: "Walter White",
    last_words: "Bueno... adiós, Lydia."
  }
];

let tabActual = "characters";
const cacheDatos = {};

const tabsBb = document.getElementById("tabs-bb");
const inputBuscar = document.getElementById("input-buscar-bb");
const btnFraseRandom = document.getElementById("btn-frase-random-bb");
const tarjetaFraseRandom = document.getElementById("tarjeta-frase-random");
const textoFraseRandom = document.getElementById("texto-frase-random");
const autorFraseRandom = document.getElementById("autor-frase-random");
const estadoBb = document.getElementById("estado-bb");
const alertaBb = document.getElementById("alerta-bb");
const contenedor = document.getElementById("contenedor-bb");

const modalElemento = new bootstrap.Modal(document.getElementById("modal-bb"));
const modalTitulo = document.getElementById("modal-bb-titulo");
const modalCuerpo = document.getElementById("modal-bb-cuerpo");

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

function crearPlaceholderSvg(nombre) {
  const iniciales =
    (nombre || "BB")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase().replace(/[^A-Z0-9]/g, ""))
      .join("") || "BB";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#198754"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="120" font-weight="bold">${iniciales}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function badgeEstadoPersonaje(status) {
  const s = (status || "").toLowerCase();
  if (s.includes("alive")) return "bg-success";
  if (s.includes("deceased") || s.includes("dead")) return "bg-danger";
  return "bg-secondary";
}

async function obtenerRespaldoSeccion(tab) {
  if (tab === "characters") {
    const res = await fetch(`https://api.tvmaze.com/shows/${TVMAZE_SHOW_ID}/cast`);
    if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
    const cast = await res.json();

    return cast.map((item) => ({
      name: item.character?.name || "Desconocido",
      nickname: item.character?.name?.split(" ")[0] || "Sin alias",
      portrayed: item.person?.name || "Desconocido",
      img: item.character?.image?.medium || item.person?.image?.medium || "",
      status: "Breaking Bad",
      birthday: item.person?.birthday || "Desconocido",
      occupation: ["Personaje de Breaking Bad"],
      appearance: [1, 2, 3, 4, 5]
    }));
  }

  if (tab === "quotes") {
    const res = await fetch(BB_QUOTES_FALLBACK);
    if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
    return await res.json();
  }

  if (tab === "episodes") {
    const res = await fetch(`https://api.tvmaze.com/shows/${TVMAZE_SHOW_ID}/episodes`);
    if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
    const episodios = await res.json();

    return episodios.map((ep) => ({
      season: ep.season,
      episode: ep.number,
      title: ep.name,
      air_date: ep.airdate,
      series: "Breaking Bad"
    }));
  }

  return MUERTES_FALLBACK;
}

async function obtenerSeccion(tab) {
  if (cacheDatos[tab]) return cacheDatos[tab];

  try {
    const res = await fetch(`${BB_API}/${tab}`);
    if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
    const data = await res.json();
    const lista = Array.isArray(data) ? data : data.data || [];
    cacheDatos[tab] = lista;
    return lista;
  } catch {
    const listaRespaldo = await obtenerRespaldoSeccion(tab);
    cacheDatos[tab] = listaRespaldo;
    return listaRespaldo;
  }
}

async function cargarSeccion() {
  alertaBb.classList.add("d-none");
  estadoBb.textContent = "Cargando información...";
  contenedor.innerHTML = `
    <div class="col-12 text-center py-4">
      <div class="spinner-border text-primary" role="status"></div>
    </div>`;

  try {
    const lista = await obtenerSeccion(tabActual);
    estadoBb.textContent = `${lista.length} registros cargados.`;
    renderizar();
  } catch (error) {
    contenedor.innerHTML = "";
    alertaBb.textContent = `No se pudieron cargar los datos de Breaking Bad (${error.message}).`;
    alertaBb.classList.remove("d-none");
    estadoBb.textContent = "Error al cargar.";
  }
}

function filtrarLista(lista) {
  const q = inputBuscar.value.trim().toLowerCase();
  if (!q) return lista;

  return lista.filter((item) => {
    if (tabActual === "characters") {
      return (
        (item.name || "").toLowerCase().includes(q) ||
        (item.nickname || "").toLowerCase().includes(q) ||
        (item.portrayed || "").toLowerCase().includes(q)
      );
    }
    if (tabActual === "quotes") {
      return (
        (item.quote || "").toLowerCase().includes(q) ||
        (item.author || "").toLowerCase().includes(q)
      );
    }
    if (tabActual === "episodes") {
      return (
        (item.title || "").toLowerCase().includes(q) ||
        String(item.season || "").toLowerCase().includes(q) ||
        (item.series || "").toLowerCase().includes(q)
      );
    }
    return (
      (item.death || "").toLowerCase().includes(q) ||
      (item.cause || "").toLowerCase().includes(q) ||
      (item.responsible || "").toLowerCase().includes(q)
    );
  });
}

function renderizar() {
  const lista = filtrarLista(cacheDatos[tabActual] || []);

  if (lista.length === 0) {
    contenedor.innerHTML = `<div class="col-12 text-center text-muted py-4">No hay coincidencias para tu búsqueda.</div>`;
    return;
  }

  if (tabActual === "characters") {
    contenedor.innerHTML = lista
      .map((p, idx) => {
        const placeholder = crearPlaceholderSvg(p.name);
        const imgUrl = p.img || placeholder;
        return `
          <div class="col-12 col-sm-6 col-md-4">
            <div class="card h-100 border-0 shadow-sm">
              <img src="${escaparHtml(imgUrl)}" class="card-img-top object-fit-cover" style="height: 240px;"
                alt="${escaparHtml(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='${placeholder}'" />
              <div class="card-body d-flex flex-column">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                  <h6 class="fw-bold mb-0">${escaparHtml(p.name)}</h6>
                  <span class="badge ${badgeEstadoPersonaje(p.status)}">${escaparHtml(p.status || "N/A")}</span>
                </div>
                <div class="text-muted small mb-2">Alias: <strong>${escaparHtml(p.nickname || "Sin alias")}</strong></div>
                <div class="text-muted small mb-3">Actor: ${escaparHtml(p.portrayed || "Desconocido")}</div>
                <button type="button" class="btn btn-outline-primary btn-sm mt-auto" data-char-idx="${idx}">
                  Ver detalle
                </button>
              </div>
            </div>
          </div>`;
      })
      .join("");
    return;
  }

  if (tabActual === "quotes") {
    contenedor.innerHTML = lista
      .map(
        (c) => `
        <div class="col-12 col-md-6">
          <div class="card h-100 border-0 shadow-sm">
            <div class="card-body">
              <p class="fw-semibold mb-2">“${escaparHtml(c.quote)}”</p>
              <div class="text-muted small">— ${escaparHtml(c.author || "Desconocido")} ${
          c.series ? `<span class="badge bg-light text-dark ms-1">${escaparHtml(c.series)}</span>` : ""
        }</div>
            </div>
          </div>
        </div>`
      )
      .join("");
    return;
  }

  if (tabActual === "episodes") {
    contenedor.innerHTML = lista
      .map(
        (ep) => `
        <div class="col-12 col-md-6">
          <div class="card h-100 border-0 shadow-sm">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="badge bg-success">Temp. ${escaparHtml(ep.season)} • Ep. ${escaparHtml(ep.episode)}</span>
                <span class="text-muted small">${escaparHtml(ep.air_date || "")}</span>
              </div>
              <h6 class="fw-bold mb-1">${escaparHtml(ep.title)}</h6>
              <div class="text-muted small">${escaparHtml(ep.series || "Breaking Bad")}</div>
            </div>
          </div>
        </div>`
      )
      .join("");
    return;
  }

  contenedor.innerHTML = lista
    .map(
      (m) => `
      <div class="col-12 col-md-6">
        <div class="card h-100 border-0 shadow-sm">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-1">
              <h6 class="fw-bold mb-0">${escaparHtml(m.death)}</h6>
              <span class="badge bg-dark">T${escaparHtml(m.season)} E${escaparHtml(m.episode)}</span>
            </div>
            <p class="text-muted small mb-1"><strong>Causa:</strong> ${escaparHtml(m.cause || "N/A")}</p>
            <p class="text-muted small mb-1"><strong>Responsable:</strong> ${escaparHtml(m.responsible || "N/A")}</p>
            ${m.last_words ? `<p class="text-muted small fst-italic mb-0">Últimas palabras: “${escaparHtml(m.last_words)}”</p>` : ""}
          </div>
        </div>
      </div>`
    )
    .join("");
}

function mostrarDetallePersonaje(p) {
  const placeholder = crearPlaceholderSvg(p.name);
  const ocupaciones = Array.isArray(p.occupation) ? p.occupation.join(", ") : p.occupation || "N/A";
  const temporadas = Array.isArray(p.appearance) && p.appearance.length > 0 ? p.appearance.join(", ") : "N/A";

  modalTitulo.textContent = p.name;
  modalCuerpo.innerHTML = `
    <div class="text-center mb-3">
      <img src="${escaparHtml(p.img || placeholder)}" alt="${escaparHtml(p.name)}"
        class="rounded shadow-sm img-fluid object-fit-cover" style="max-height: 260px;"
        onerror="this.onerror=null;this.src='${placeholder}'" />
    </div>
    <ul class="list-group list-group-flush small">
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Alias</span>
        <span class="fw-semibold">${escaparHtml(p.nickname || "Sin alias")}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Estado</span>
        <span class="badge ${badgeEstadoPersonaje(p.status)}">${escaparHtml(p.status || "Desconocido")}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Actor</span>
        <span class="fw-semibold">${escaparHtml(p.portrayed || "Desconocido")}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Nacimiento</span>
        <span class="fw-semibold">${escaparHtml(p.birthday || "Desconocido")}</span>
      </li>
      <li class="list-group-item">
        <div class="text-muted mb-1">Ocupación</div>
        <div class="fw-semibold">${escaparHtml(ocupaciones)}</div>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Temporadas</span>
        <span class="fw-semibold">${escaparHtml(temporadas)}</span>
      </li>
    </ul>`;
  modalElemento.show();
}

async function mostrarFraseAleatoria() {
  try {
    let cita = null;
    try {
      const citas = await obtenerSeccion("quotes");
      if (citas.length > 0) {
        cita = citas[Math.floor(Math.random() * citas.length)];
      }
    } catch {
      const res = await fetch("https://api.breakingbadquotes.xyz/v1/quotes");
      const arr = await res.json();
      cita = arr[0];
    }

    if (cita) {
      textoFraseRandom.textContent = `“${cita.quote}”`;
      autorFraseRandom.textContent = cita.author || "Personaje de Breaking Bad";
      tarjetaFraseRandom.classList.remove("d-none");
    }
  } catch {
    alertaBb.textContent = "No se pudo obtener una frase aleatoria en este momento.";
    alertaBb.classList.remove("d-none");
  }
}

contenedor.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-char-idx]");
  if (!btn) return;
  const listaFiltrada = filtrarLista(cacheDatos.characters || []);
  const personaje = listaFiltrada[Number(btn.dataset.charIdx)];
  if (personaje) mostrarDetallePersonaje(personaje);
});

tabsBb.querySelectorAll("button").forEach((btn) => {
  btn.addEventListener("click", () => {
    tabActual = btn.dataset.tab;
    inputBuscar.value = "";

    tabsBb.querySelectorAll("button").forEach((b) => {
      b.className = b.dataset.tab === tabActual ? "btn btn-primary" : "btn btn-outline-primary";
    });

    cargarSeccion();
  });
});

inputBuscar.addEventListener("input", renderizar);
btnFraseRandom.addEventListener("click", mostrarFraseAleatoria);

document.addEventListener("DOMContentLoaded", cargarSeccion);