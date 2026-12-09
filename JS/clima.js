const OWM_API_KEY = "f82388e50df9ccebb6da6be3e70673d8";

const formBuscarClima = document.getElementById("form-buscar-clima");
const inputCiudad = document.getElementById("input-ciudad");
const btnMiUbicacion = document.getElementById("btn-mi-ubicacion");
const alertaClima = document.getElementById("alerta-clima");
const etiquetaUbicacion = document.getElementById("etiqueta-ubicacion");
const contenedorGrafica = document.getElementById("contenedor-grafica-horas");
const contenedorPronostico = document.getElementById("contenedor-pronostico");
const tabsGrafica = document.getElementById("tabs-grafica");
const btnUnidadC = document.getElementById("btn-unidad-c");
const btnUnidadF = document.getElementById("btn-unidad-f");

let unidad = "C"; // "C" o "F"
let metricaActiva = "temp"; // "temp", "pop" o "wind"
let diaSeleccionadoIdx = 0;
let diasPronostico = [];
let datosActualesCache = null;

function convertirTemp(tempCelsius) {
  if (unidad === "F") {
    return Math.round((tempCelsius * 9) / 5 + 32);
  }
  return Math.round(tempCelsius);
}

function formatearHoraSimple(unixTimestamp, timezoneOffset = 0) {
  const fecha = new Date((unixTimestamp + timezoneOffset) * 1000);
  return fecha.toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  });
}

function formatearHoraCorta(unixTimestamp, timezoneOffset = 0) {
  const fecha = new Date((unixTimestamp + timezoneOffset) * 1000);
  let hora = fecha.getUTCHours();
  const sufijo = hora >= 12 ? "p.m." : "a.m.";
  hora = hora % 12;
  if (hora === 0) hora = 12;
  return `${hora} ${sufijo}`;
}

async function obtenerClimaPorCoordenadas(lat, lon, esGps = true) {
  alertaClima.classList.add("d-none");
  etiquetaUbicacion.textContent = esGps ? "Tu ubicación" : "Ciudad buscada";

  try {
    const [resActual, resForecast] = await Promise.all([
      fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OWM_API_KEY}&units=metric&lang=es`
      ),
      fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${OWM_API_KEY}&units=metric&lang=es`
      ),
    ]);

    if (!resActual.ok) {
      if (resActual.status === 401) {
        throw new Error(
          "OpenWeatherMap aún está activando tu API Key nueva (puede tardar hasta 2 horas tras crear la cuenta)."
        );
      }
      throw new Error(`No se pudo obtener el clima (error ${resActual.status}).`);
    }

    const dataActual = await resActual.json();
    const dataForecast = resForecast.ok ? await resForecast.json() : { list: [] };

    datosActualesCache = dataActual;
    procesarPronostico7Dias(dataActual, dataForecast);
    diaSeleccionadoIdx = 0;
    actualizarVistaCompleta();
  } catch (error) {
    alertaClima.classList.remove("d-none");
    alertaClima.textContent = error.message;
  }
}

async function obtenerClimaPorCiudad(ciudad) {
  alertaClima.classList.add("d-none");

  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
        ciudad
      )}&appid=${OWM_API_KEY}&units=metric&lang=es`
    );

    if (!res.ok) {
      throw new Error("No se encontró ese municipio o ciudad.");
    }

    const data = await res.json();
    await obtenerClimaPorCoordenadas(data.coord.lat, data.coord.lon, false);
  } catch (error) {
    alertaClima.classList.remove("d-none");
    alertaClima.textContent = error.message;
  }
}

// Construir los 7 días y sus bloques de 8 horas (cada 3 horas)
function procesarPronostico7Dias(dataActual, dataForecast) {
  const diasCortos = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const diasLargos = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const tz = dataActual.timezone || 0;
  const lista = dataForecast.list || [];

  const agrupadosPorFecha = {};
  lista.forEach((item) => {
    const fechaLocal = new Date((item.dt + tz) * 1000);
    const clave = fechaLocal.toISOString().split("T")[0];
    if (!agrupadosPorFecha[clave]) agrupadosPorFecha[clave] = [];
    agrupadosPorFecha[clave].push(item);
  });

  const claves = Object.keys(agrupadosPorFecha);
  diasPronostico = [];

  for (let i = 0; i < 7; i++) {
    const fecha = new Date(Date.now() + tz * 1000 + i * 86400000);
    const diaSemanaIdx = fecha.getUTCDay();
    const diaCorto = diasCortos[diaSemanaIdx];
    const diaLargo = diasLargos[diaSemanaIdx];

    // Bloques horarios para este día
    let bloques = [];
    if (i === 0 && lista.length >= 8) {
      // Para hoy: próximas 24 horas en 8 intervalos de 3 horas (exacto como Google)
      bloques = lista.slice(0, 8).map((item) => ({
        hora: formatearHoraCorta(item.dt, tz),
        tempC: item.main.temp,
        pop: Math.round((item.pop || 0) * 100),
        wind: Math.round((item.wind?.speed || 0) * 3.6),
      }));
    } else if (claves[i] && agrupadosPorFecha[claves[i]].length > 0) {
      const itemsDia = agrupadosPorFecha[claves[i]];
      bloques = itemsDia.map((item) => ({
        hora: formatearHoraCorta(item.dt, tz),
        tempC: item.main.temp,
        pop: Math.round((item.pop || 0) * 100),
        wind: Math.round((item.wind?.speed || 0) * 3.6),
      }));
    }

    const itemsRef = agrupadosPorFecha[claves[i]] || agrupadosPorFecha[claves[claves.length - 1]] || [];
    const maxC =
      itemsRef.length > 0
        ? Math.max(...itemsRef.map((x) => x.main.temp_max))
        : dataActual.main.temp_max;
    const minC =
      itemsRef.length > 0
        ? Math.min(...itemsRef.map((x) => x.main.temp_min))
        : dataActual.main.temp_min;
    const popMax =
      itemsRef.length > 0 ? Math.round(Math.max(...itemsRef.map((x) => (x.pop || 0) * 100))) : 0;
    const windProm =
      itemsRef.length > 0
        ? Math.round(
            (itemsRef.reduce((acc, x) => acc + (x.wind?.speed || 0), 0) / itemsRef.length) * 3.6
          )
        : Math.round(dataActual.wind.speed * 3.6);
    const humProm =
      itemsRef.length > 0
        ? Math.round(itemsRef.reduce((acc, x) => acc + x.main.humidity, 0) / itemsRef.length)
        : dataActual.main.humidity;

    const medioItem = itemsRef[Math.floor(itemsRef.length / 2)];
    const icon = i === 0 ? dataActual.weather[0].icon : medioItem?.weather[0]?.icon || dataActual.weather[0].icon;
    const descripcion =
      i === 0
        ? dataActual.weather[0].description
        : medioItem?.weather[0]?.description || dataActual.weather[0].description;

    // Si un día lejano (día 6 o 7) no tiene 8 puntos horarios en la API gratuita, interpolamos las 8 horas del día
    if (bloques.length < 4) {
      const horasFijas = ["12 a.m.", "3 a.m.", "6 a.m.", "9 a.m.", "12 p.m.", "3 p.m.", "6 p.m.", "9 p.m."];
      const curva = [0.25, 0.1, 0.0, 0.45, 0.85, 1.0, 0.7, 0.4];
      bloques = horasFijas.map((h, idx) => ({
        hora: h,
        tempC: minC + (maxC - minC) * curva[idx],
        pop: popMax,
        wind: windProm,
      }));
    }

    diasPronostico.push({
      diaCorto,
      diaLargo,
      icon,
      descripcion,
      tempActualC: i === 0 ? dataActual.main.temp : maxC,
      maxC,
      minC,
      pop: popMax,
      humedad: humProm,
      viento: windProm,
      bloques,
    });
  }
}

function actualizarVistaCompleta() {
  if (!datosActualesCache || diasPronostico.length === 0) return;
  const dia = diasPronostico[diaSeleccionadoIdx];

  // Cabecera principal
  document.getElementById("clima-ciudad").textContent = `${datosActualesCache.name}, ${datosActualesCache.sys.country}`;
  const icono = document.getElementById("clima-icono");
  icono.src = `https://openweathermap.org/img/wn/${dia.icon}@2x.png`;
  icono.classList.remove("d-none");

  document.getElementById("clima-temp").textContent = convertirTemp(dia.tempActualC);
  document.getElementById("clima-pop").textContent = `${dia.pop}%`;
  document.getElementById("clima-humedad").textContent = `${dia.humedad}%`;
  document.getElementById("clima-viento").textContent = `a ${dia.viento} km/h`;
  document.getElementById("clima-dia-texto").textContent = dia.diaLargo;
  document.getElementById("clima-descripcion").textContent = dia.descripcion;

  // Datos extra inferiores
  document.getElementById("clima-sensacion").textContent = `${convertirTemp(datosActualesCache.main.feels_like)}°${unidad}`;
  document.getElementById("clima-presion").textContent = `${datosActualesCache.main.pressure} hPa`;
  document.getElementById("clima-amanecer").textContent = formatearHoraSimple(
    datosActualesCache.sys.sunrise,
    datosActualesCache.timezone
  );
  document.getElementById("clima-atardecer").textContent = formatearHoraSimple(
    datosActualesCache.sys.sunset,
    datosActualesCache.timezone
  );
  document.getElementById("clima-visibilidad").textContent = `${(datosActualesCache.visibility / 1000).toFixed(1)} km`;

  renderizarGraficaHoraria(dia.bloques);
  renderizarTarjetas7Dias();
}

// Dibujar gráfica SVG suave estilo Google Clima
function renderizarGraficaHoraria(bloques) {
  const ancho = 720;
  const alto = 140;
  const padX = 42;
  const topY = 34;
  const bottomY = 104;

  const valores = bloques.map((b) => {
    if (metricaActiva === "temp") return convertirTemp(b.tempC);
    if (metricaActiva === "pop") return b.pop;
    return b.wind;
  });

  const minVal = Math.min(...valores);
  const maxVal = Math.max(...valores);
  const rango = maxVal - minVal || 1;

  const colores = {
    temp: { linea: "#fbbc04", rellenoTop: "rgba(251, 188, 4, 0.35)", rellenoBot: "rgba(251, 188, 4, 0.02)", sufijo: "" },
    pop: { linea: "#8ab4f8", rellenoTop: "rgba(138, 180, 248, 0.35)", rellenoBot: "rgba(138, 180, 248, 0.02)", sufijo: "%" },
    wind: { linea: "#78d9ec", rellenoTop: "rgba(120, 217, 236, 0.35)", rellenoBot: "rgba(120, 217, 236, 0.02)", sufijo: " km/h" },
  };
  const estilo = colores[metricaActiva];

  const puntos = bloques.map((b, i) => {
    const pasoX = bloques.length > 1 ? (ancho - padX * 2) / (bloques.length - 1) : 0;
    const x = padX + i * pasoX;
    const normalizado = (valores[i] - minVal) / rango;
    const y = bottomY - 12 - normalizado * (bottomY - topY - 18);
    return { x, y, valor: valores[i], hora: b.hora };
  });

  // Curva suave Bézier
  let pathLinea = `M ${puntos[0].x} ${puntos[0].y}`;
  for (let i = 0; i < puntos.length - 1; i++) {
    const p0 = puntos[i];
    const p1 = puntos[i + 1];
    const cx = (p0.x + p1.x) / 2;
    pathLinea += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }

  const pathArea = `${pathLinea} L ${puntos[puntos.length - 1].x} ${bottomY} L ${puntos[0].x} ${bottomY} Z`;

  const textosValores = puntos
    .map(
      (p) => `
      <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" fill="#e8eaed" font-size="13" font-weight="500">
        ${p.valor}${estilo.sufijo}
      </text>`
    )
    .join("");

  const textosHoras = puntos
    .map(
      (p) => `
      <text x="${p.x}" y="${alto - 8}" text-anchor="middle" fill="#9aa0a6" font-size="12">
        ${p.hora}
      </text>`
    )
    .join("");

  contenedorGrafica.innerHTML = `
    <svg viewBox="0 0 ${ancho} ${alto}" class="w-100" style="min-width: 560px; height: 145px;">
      <defs>
        <linearGradient id="gradienteClima" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${estilo.rellenoTop}" />
          <stop offset="100%" stop-color="${estilo.rellenoBot}" />
        </linearGradient>
      </defs>
      <path d="${pathArea}" fill="url(#gradienteClima)" />
      <path d="${pathLinea}" fill="none" stroke="${estilo.linea}" stroke-width="2.5" stroke-linecap="round" />
      <line x1="${padX - 15}" y1="${bottomY}" x2="${ancho - padX + 15}" y2="${bottomY}" stroke="#3c4043" stroke-width="1" />
      ${textosValores}
      ${textosHoras}
    </svg>
  `;
}

// Renderizar las tarjetas inferiores de los 7 días
function renderizarTarjetas7Dias() {
  contenedorPronostico.innerHTML = diasPronostico
    .map((dia, idx) => {
      const activo = idx === diaSeleccionadoIdx;
      const fondo = activo ? "background-color: #303134;" : "background-color: transparent;";

      return `
        <div class="col">
          <button
            type="button"
            data-dia-idx="${idx}"
            class="btn w-100 text-center rounded-3 py-2 px-1 border-0"
            style="${fondo}"
          >
            <div class="text-light small fw-semibold mb-1">${dia.diaCorto}</div>
            <img
              src="https://openweathermap.org/img/wn/${dia.icon}@2x.png"
              alt="${dia.descripcion}"
              width="42"
              height="42"
            />
            <div class="small mt-1">
              <span class="text-light fw-semibold">${convertirTemp(dia.maxC)}°</span>
              <span class="text-secondary ms-1">${convertirTemp(dia.minC)}°</span>
            </div>
          </button>
        </div>`;
    })
    .join("");
}

// Eventos de pestañas (Temperatura, Precipitaciones, Viento)
tabsGrafica.querySelectorAll("button").forEach((btn) => {
  btn.addEventListener("click", () => {
    metricaActiva = btn.dataset.metrica;

    const bordeColor = {
      temp: "border-warning",
      pop: "border-info",
      wind: "border-primary",
    }[metricaActiva];

    tabsGrafica.querySelectorAll("button").forEach((b) => {
      if (b.dataset.metrica === metricaActiva) {
        b.className = `btn btn-link px-0 pb-2 text-decoration-none text-white fw-semibold rounded-0 border-bottom border-3 ${bordeColor}`;
      } else {
        b.className = "btn btn-link px-0 pb-2 text-decoration-none text-secondary rounded-0";
      }
    });

    actualizarVistaCompleta();
  });
});

// Evento al hacer clic en alguno de los 7 días inferiores
contenedorPronostico.addEventListener("click", (e) => {
  const btnDia = e.target.closest("button[data-dia-idx]");
  if (!btnDia) return;
  diaSeleccionadoIdx = Number(btnDia.dataset.diaIdx);
  actualizarVistaCompleta();
});

// Cambio de unidad °C / °F
btnUnidadC.addEventListener("click", () => {
  unidad = "C";
  btnUnidadC.className = "btn btn-link p-0 text-decoration-none fw-semibold text-white";
  btnUnidadF.className = "btn btn-link p-0 text-decoration-none text-secondary";
  actualizarVistaCompleta();
});

btnUnidadF.addEventListener("click", () => {
  unidad = "F";
  btnUnidadF.className = "btn btn-link p-0 text-decoration-none fw-semibold text-white";
  btnUnidadC.className = "btn btn-link p-0 text-decoration-none text-secondary";
  actualizarVistaCompleta();
});

function iniciarGeolocalizacion() {
  if ("geolocation" in navigator) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        obtenerClimaPorCoordenadas(pos.coords.latitude, pos.coords.longitude, true);
      },
      () => {
        obtenerClimaPorCiudad("Tecámac,MX");
      },
      { timeout: 4000 }
    );
  } else {
    obtenerClimaPorCiudad("Tecámac,MX");
  }
}

formBuscarClima.addEventListener("submit", (e) => {
  e.preventDefault();
  const ciudad = inputCiudad.value.trim();
  if (ciudad) obtenerClimaPorCiudad(ciudad);
});

btnMiUbicacion.addEventListener("click", iniciarGeolocalizacion);
document.addEventListener("DOMContentLoaded", iniciarGeolocalizacion);