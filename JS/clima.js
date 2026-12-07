const OWM_API_KEY = "f82388e50df9ccebb6da6be3e70673d8";

const formBuscarClima = document.getElementById("form-buscar-clima");
const inputCiudad = document.getElementById("input-ciudad");
const btnMiUbicacion = document.getElementById("btn-mi-ubicacion");
const alertaClima = document.getElementById("alerta-clima");
const etiquetaUbicacion = document.getElementById("etiqueta-ubicacion");
const contenedorPronostico = document.getElementById("contenedor-pronostico");

function formatearHora(unixTimestamp, timezoneOffset = 0) {
  const fecha = new Date((unixTimestamp + timezoneOffset) * 1000);
  return fecha.toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  });
}

async function obtenerClimaPorCoordenadas(lat, lon, esGps = true) {
  if (!OWM_API_KEY || OWM_API_KEY === "TU_API_KEY_AQUI") {
    alertaClima.classList.remove("d-none");
    alertaClima.innerHTML = `Coloca tu API Key de <strong>OpenWeatherMap</strong> en la constante <code>OWM_API_KEY</code> dentro de <code>clima.js</code>.`;
    return;
  }

  alertaClima.classList.add("d-none");
  etiquetaUbicacion.innerHTML = esGps
    ? `<i class="bi bi-geo-alt-fill text-danger me-1"></i>Tu ubicación`
    : `<i class="bi bi-search text-primary me-1"></i>Ciudad buscada`;

  try {
    const resActual = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OWM_API_KEY}&units=metric&lang=es`
    );

    if (!resActual.ok) {
      throw new Error("No se pudo obtener el clima. Verifica que tu API Key esté activa.");
    }

    const dataActual = await resActual.json();
    renderizarClimaActual(dataActual);
    await cargarPronostico7Dias(lat, lon, dataActual);
  } catch (error) {
    alertaClima.classList.remove("d-none");
    alertaClima.textContent = error.message;
  }
}

async function obtenerClimaPorCiudad(ciudad) {
  if (!OWM_API_KEY || OWM_API_KEY === "TU_API_KEY_AQUI") {
    alertaClima.classList.remove("d-none");
    alertaClima.textContent = "Coloca tu OWM_API_KEY en clima.js antes de buscar.";
    return;
  }

  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
        ciudad
      )}&appid=${OWM_API_KEY}&units=metric&lang=es`
    );
    if (!res.ok) throw new Error("No se encontró ese municipio o ciudad.");

    const data = await res.json();
    await obtenerClimaPorCoordenadas(data.coord.lat, data.coord.lon, false);
  } catch (error) {
    alertaClima.classList.remove("d-none");
    alertaClima.textContent = error.message;
  }
}

function renderizarClimaActual(data) {
  document.getElementById("clima-ciudad").textContent = `${data.name}, ${data.sys.country}`;
  document.getElementById("clima-descripcion").textContent = data.weather[0].description;

  const icono = document.getElementById("clima-icono");
  icono.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
  icono.classList.remove("d-none");

  document.getElementById("clima-temp").textContent = `${Math.round(data.main.temp)}°C`;
  document.getElementById("clima-sensacion").textContent = `${Math.round(data.main.feels_like)}°C`;
  document.getElementById("clima-humedad").textContent = `${data.main.humidity}%`;
  document.getElementById("clima-viento").textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
  document.getElementById("clima-presion").textContent = `${data.main.pressure} hPa`;
  document.getElementById("clima-minmax").textContent = `${Math.round(data.main.temp_min)}° / ${Math.round(
    data.main.temp_max
  )}°`;
  document.getElementById("clima-amanecer").textContent = formatearHora(data.sys.sunrise, data.timezone);
  document.getElementById("clima-atardecer").textContent = formatearHora(data.sys.sunset, data.timezone);
  document.getElementById("clima-visibilidad").textContent = `${(data.visibility / 1000).toFixed(1)} km`;
}

async function cargarPronostico7Dias(lat, lon, dataActual) {
  const diasSemana = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  let listaDias = [];

  try {
    const resOneCall = await fetch(
      `https://api.openweathermap.org/data/3.0/onecall?lat=${lat}&lon=${lon}&exclude=minutely,hourly,alerts&appid=${OWM_API_KEY}&units=metric&lang=es`
    );
    if (resOneCall.ok) {
      const dataOneCall = await resOneCall.json();
      listaDias = dataOneCall.daily.slice(0, 7).map((d, index) => {
        const fecha = new Date(d.dt * 1000);
        const titulo = index === 0 ? "Hoy" : `${diasSemana[fecha.getDay()]} ${fecha.getDate()}`;
        return {
          titulo,
          icon: d.weather[0].icon,
          descripcion: d.weather[0].description,
          max: Math.round(d.temp.max),
          min: Math.round(d.temp.min),
          pop: Math.round((d.pop || 0) * 100),
        };
      });
    }
  } catch (_) {}

  if (listaDias.length === 0) {
    const resForecast = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${OWM_API_KEY}&units=metric&lang=es`
    );
    const dataForecast = await resForecast.json();

    const agrupados = {};
    dataForecast.list.forEach((item) => {
      const fechaClave = item.dt_txt.split(" ")[0];
      if (!agrupados[fechaClave]) {
        agrupados[fechaClave] = {
          temps: [],
          pops: [],
          icon: item.weather[0].icon,
          descripcion: item.weather[0].description,
        };
      }
      agrupados[fechaClave].temps.push(item.main.temp);
      agrupados[fechaClave].pops.push(item.pop || 0);
      if (item.dt_txt.includes("12:00:00")) {
        agrupados[fechaClave].icon = item.weather[0].icon;
        agrupados[fechaClave].descripcion = item.weather[0].description;
      }
    });

    const claves = Object.keys(agrupados);
    for (let i = 0; i < 7; i++) {
      const fecha = new Date();
      fecha.setDate(fecha.getDate() + i);
      const titulo = i === 0 ? "Hoy" : `${diasSemana[fecha.getDay()]} ${fecha.getDate()}`;

      const ref = agrupados[claves[i]] || agrupados[claves[claves.length - 1]];
      listaDias.push({
        titulo,
        icon: ref ? ref.icon : dataActual.weather[0].icon,
        descripcion: ref ? ref.descripcion : dataActual.weather[0].description,
        max: ref ? Math.round(Math.max(...ref.temps)) : Math.round(dataActual.main.temp_max),
        min: ref ? Math.round(Math.min(...ref.temps)) : Math.round(dataActual.main.temp_min),
        pop: ref ? Math.round(Math.max(...ref.pops) * 100) : 0,
      });
    }
  }

  contenedorPronostico.innerHTML = listaDias
    .map(
      (dia) => `
      <div class="col-6">
        <div class="card border-0 shadow-sm text-center p-3 h-100">
          <div class="fw-bold mb-1">${dia.titulo}</div>
          <div>
            <img src="https://openweathermap.org/img/wn/${dia.icon}@2x.png" alt="${dia.descripcion}" width="48" height="48" />
          </div>
          <div class="text-muted small text-capitalize mb-1">${dia.descripcion}</div>
          <div class="fw-bold">
            <span>${dia.max}°</span>
            <span class="text-muted fw-normal ms-1">${dia.min}°</span>
          </div>
          <div class="text-primary small mt-1">
            <i class="bi bi-droplet-fill"></i> ${dia.pop}%
          </div>
        </div>
      </div>`
    )
    .join("");
}

function iniciarGeolocalizacion() {
  if ("geolocation" in navigator) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        obtenerClimaPorCoordenadas(pos.coords.latitude, pos.coords.longitude, true);
      },
      () => {
        obtenerClimaPorCiudad("Tecámac,MX");
      }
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