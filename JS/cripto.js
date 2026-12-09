const CRIPTO_API = "https://api.coinpaprika.com/v1/tickers?quotes=USD,MXN,EUR";
const COINGECKO_FALLBACK =
  "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false";

let monedas = [];
let monedaFiat = "USD";

const inputBuscar = document.getElementById("input-buscar-cripto");
const selectMoneda = document.getElementById("select-moneda-cripto");
const selectOrden = document.getElementById("select-orden-cripto");
const btnActualizar = document.getElementById("btn-actualizar-cripto");
const estadoCripto = document.getElementById("estado-cripto");
const ultimaAct = document.getElementById("ultima-act-cripto");
const alertaCripto = document.getElementById("alerta-cripto");
const tablaCripto = document.getElementById("tabla-cripto");

const inputCantidad = document.getElementById("input-cantidad-cripto");
const selectConversor = document.getElementById("select-conversor-cripto");
const resultadoConversor = document.getElementById("resultado-conversor");

const modalElemento = new bootstrap.Modal(document.getElementById("modal-cripto"));
const modalTitulo = document.getElementById("modal-cripto-titulo");
const modalCuerpo = document.getElementById("modal-cripto-cuerpo");

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

function formatearDinero(valor, fiat) {
  if (typeof valor !== "number" || Number.isNaN(valor)) return "--";
  const maxDecimals = valor >= 1 ? 2 : valor >= 0.01 ? 4 : 6;
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: fiat,
    minimumFractionDigits: 2,
    maximumFractionDigits: maxDecimals,
  }).format(valor);
}

function formatearCompacto(valor, fiat) {
  if (typeof valor !== "number" || Number.isNaN(valor)) return "--";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: fiat,
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(valor);
}

function obtenerQuoteInfo(moneda) {
  if (moneda.quotes?.[monedaFiat]) {
    return { quote: moneda.quotes[monedaFiat], fiat: monedaFiat };
  }
  return { quote: moneda.quotes?.USD || {}, fiat: "USD" };
}

function normalizarCoinGecko(lista) {
  return lista.map((item, idx) => ({
    id: item.id,
    name: item.name,
    symbol: (item.symbol || "").toUpperCase(),
    rank: item.market_cap_rank || idx + 1,
    circulating_supply: item.circulating_supply || 0,
    logoUrl: item.image || "",
    quotes: {
      USD: {
        price: item.current_price,
        market_cap: item.market_cap,
        volume_24h: item.total_volume,
        percent_change_24h: item.price_change_percentage_24h,
        percent_change_7d: null,
        ath_price: item.ath,
      },
    },
  }));
}

async function cargarCriptomonedas() {
  alertaCripto.classList.add("d-none");
  estadoCripto.textContent = "Cargando cotizaciones en tiempo real...";
  tablaCripto.innerHTML = `
    <tr>
      <td colspan="6" class="text-center py-4">
        <div class="spinner-border text-primary" role="status"></div>
      </td>
    </tr>`;

  try {
    let data = null;
    try {
      const res = await fetch(CRIPTO_API);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const crudos = await res.json();
      data = crudos
        .filter((item) => item.rank > 0 && item.quotes?.USD?.price > 0)
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 50);
    } catch {
      const resFallback = await fetch(COINGECKO_FALLBACK);
      if (!resFallback.ok) {
        throw new Error(`No se pudieron cargar las cotizaciones (HTTP ${resFallback.status}).`);
      }
      data = normalizarCoinGecko(await resFallback.json());
    }

    monedas = data;
    estadoCripto.textContent = `Top ${monedas.length} criptomonedas cargadas.`;
    ultimaAct.textContent = `Actualizado: ${new Date().toLocaleTimeString("es-MX", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })}`;

    poblarConversor();
    actualizarConversor();
    renderizarTabla();
  } catch (error) {
    tablaCripto.innerHTML = "";
    alertaCripto.textContent = error.message;
    alertaCripto.classList.remove("d-none");
    estadoCripto.textContent = "Error al cargar mercado.";
  }
}

function poblarConversor() {
  const previa = selectConversor.value;
  selectConversor.innerHTML = monedas
    .map(
      (m) => `<option value="${escaparHtml(m.id)}">${escaparHtml(m.name)} (${escaparHtml(m.symbol)})</option>`
    )
    .join("");
  if (previa && monedas.some((m) => m.id === previa)) {
    selectConversor.value = previa;
  }
}

function actualizarConversor() {
  const cantidad = parseFloat(inputCantidad.value);
  const moneda = monedas.find((m) => m.id === selectConversor.value);
  if (!moneda || Number.isNaN(cantidad) || cantidad < 0) {
    resultadoConversor.textContent = "--";
    return;
  }
  const { quote, fiat } = obtenerQuoteInfo(moneda);
  resultadoConversor.textContent = formatearDinero(cantidad * (quote.price || 0), fiat);
}

function obtenerMonedasFiltradas() {
  const texto = inputBuscar.value.trim().toLowerCase();
  const orden = selectOrden.value;

  const filtradas = monedas.filter(
    (m) => m.name.toLowerCase().includes(texto) || m.symbol.toLowerCase().includes(texto)
  );

  return filtradas.sort((a, b) => {
    const qa = obtenerQuoteInfo(a).quote;
    const qb = obtenerQuoteInfo(b).quote;
    if (orden === "price_desc") return (qb.price || 0) - (qa.price || 0);
    if (orden === "change_desc") return (qb.percent_change_24h || 0) - (qa.percent_change_24h || 0);
    if (orden === "change_asc") return (qa.percent_change_24h || 0) - (qb.percent_change_24h || 0);
    return a.rank - b.rank;
  });
}

function renderizarTabla() {
  const lista = obtenerMonedasFiltradas();

  if (lista.length === 0) {
    tablaCripto.innerHTML = `
      <tr>
        <td colspan="6" class="text-center text-muted py-4">No se encontraron criptomonedas con ese filtro.</td>
      </tr>`;
    return;
  }

  tablaCripto.innerHTML = lista
    .map((m) => {
      const { quote: q, fiat } = obtenerQuoteInfo(m);
      const cambio = q.percent_change_24h ?? 0;
      const esPositivo = cambio >= 0;
      const logoUrl = m.logoUrl || `https://static.coinpaprika.com/coin/${encodeURIComponent(m.id)}/logo.png`;

      return `
        <tr>
          <td class="fw-semibold text-muted">${m.rank}</td>
          <td>
            <div class="d-flex align-items-center gap-2">
              <img src="${escaparHtml(logoUrl)}" alt="${escaparHtml(m.symbol)}" width="26" height="26" class="rounded-circle"
                onerror="this.style.display='none'" />
              <div>
                <div class="fw-bold small">${escaparHtml(m.name)}</div>
                <div class="text-muted" style="font-size: 0.75rem;">${escaparHtml(m.symbol)}</div>
              </div>
            </div>
          </td>
          <td class="text-end fw-semibold small">${formatearDinero(q.price, fiat)}</td>
          <td class="text-end">
            <span class="badge ${esPositivo ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger"}">
              ${esPositivo ? "+" : ""}${cambio.toFixed(2)}%
            </span>
          </td>
          <td class="text-end text-muted small d-none d-md-table-cell">${formatearCompacto(q.market_cap, fiat)}</td>
          <td class="text-end">
            <button type="button" class="btn btn-outline-primary btn-sm" data-id="${escaparHtml(m.id)}">
              Ver
            </button>
          </td>
        </tr>`;
    })
    .join("");
}

function mostrarDetalle(moneda) {
  const { quote: q, fiat } = obtenerQuoteInfo(moneda);
  const cambio24h = q.percent_change_24h ?? 0;
  const cambio7d = q.percent_change_7d;

  modalTitulo.textContent = `${moneda.name} (${moneda.symbol})`;
  modalCuerpo.innerHTML = `
    <div class="text-center mb-3">
      <div class="text-muted small">Precio actual (${fiat})</div>
      <div class="display-6 fw-bold text-primary">${formatearDinero(q.price, fiat)}</div>
    </div>
    <ul class="list-group list-group-flush small">
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Ranking</span>
        <span class="fw-semibold">#${moneda.rank}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Capitalización de mercado</span>
        <span class="fw-semibold">${formatearCompacto(q.market_cap, fiat)}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Volumen 24h</span>
        <span class="fw-semibold">${formatearCompacto(q.volume_24h, fiat)}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Cambio 24h / 7 días</span>
        <span class="fw-semibold">
          <span class="${cambio24h >= 0 ? "text-success" : "text-danger"}">${cambio24h >= 0 ? "+" : ""}${cambio24h.toFixed(2)}%</span>
          /
          <span class="${(cambio7d ?? 0) >= 0 ? "text-success" : "text-danger"}">${
    typeof cambio7d === "number" ? `${cambio7d >= 0 ? "+" : ""}${cambio7d.toFixed(2)}%` : "N/A"
  }</span>
        </span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Máximo histórico (ATH)</span>
        <span class="fw-semibold">${formatearDinero(q.ath_price, fiat)}</span>
      </li>
      <li class="list-group-item d-flex justify-content-between">
        <span class="text-muted">Suministro circulante</span>
        <span class="fw-semibold">${new Intl.NumberFormat("es-MX").format(moneda.circulating_supply || 0)} ${escaparHtml(moneda.symbol)}</span>
      </li>
    </ul>`;
  modalElemento.show();
}

tablaCripto.addEventListener("click", (e) => {
  const boton = e.target.closest("button[data-id]");
  if (!boton) return;
  const moneda = monedas.find((m) => m.id === boton.dataset.id);
  if (moneda) mostrarDetalle(moneda);
});

inputBuscar.addEventListener("input", renderizarTabla);
selectOrden.addEventListener("change", renderizarTabla);
selectMoneda.addEventListener("change", () => {
  monedaFiat = selectMoneda.value;
  actualizarConversor();
  renderizarTabla();
});
inputCantidad.addEventListener("input", actualizarConversor);
selectConversor.addEventListener("change", actualizarConversor);
btnActualizar.addEventListener("click", cargarCriptomonedas);

document.addEventListener("DOMContentLoaded", cargarCriptomonedas);
