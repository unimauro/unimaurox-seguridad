// ============================================================
// unimaurox-seguridad · mapa por región
// ============================================================

const INDICADORES = {
  victimizacion_2023: {
    label: "Victimización (% pob. 15+)",
    short: "Victimización",
    unidad: "%",
    descripcion: "% de personas víctimas de algún hecho delictivo en últimos 12 meses",
    fuente: "INEI — ENAPRES 2023",
    colorScale: ["#fef3c7", "#fcd34d", "#f59e0b", "#dc2626", "#7f1d1d"]
  },
  percepcion_inseguridad_2023: {
    label: "Percepción de inseguridad (% pob. 15+)",
    short: "Percepción",
    unidad: "%",
    descripcion: "% que cree que será víctima en los próximos 12 meses",
    fuente: "INEI — ENAPRES 2023",
    colorScale: ["#e0e7ff", "#a5b4fc", "#6366f1", "#4338ca", "#1e1b4b"]
  },
  homicidios_100k_2023: {
    label: "Homicidios por 100 mil hab.",
    short: "Homicidios",
    unidad: "/100k",
    descripcion: "Tasa de homicidios dolosos por 100 mil habitantes",
    fuente: "Sinadef / INEI 2023",
    colorScale: ["#fee2e2", "#fca5a5", "#ef4444", "#b91c1c", "#450a0a"]
  },
  denuncias_patrimoniales_2023_miles: {
    label: "Denuncias patrimoniales (miles)",
    short: "Denuncias",
    unidad: "k",
    descripcion: "Denuncias por delitos contra el patrimonio (PNP)",
    fuente: "PNP 2023",
    colorScale: ["#ecfdf5", "#86efac", "#22c55e", "#15803d", "#052e16"]
  }
};

let currentIndicador = "victimizacion_2023";
let regionesData = {};
let geojsonData = null;
let map = null;
let geoLayer = null;
let legendControl = null;
let rankingChart = null;
let datosCompletos = null;

// ----------------------------------------------------------------------
// Carga inicial
// ----------------------------------------------------------------------
async function init() {
  const [datos, geo] = await Promise.all([
    fetch("data/seguridad_regiones.json").then(r => r.json()),
    fetch("data/peru.geojson").then(r => r.json())
  ]);

  datosCompletos = datos;
  geojsonData = geo;

  datos.regiones.forEach(r => { regionesData[r.region] = r; });

  renderKpis();
  renderIndicatorSelector();
  initMap();
  renderRanking();
  renderTendencias();
}

// ----------------------------------------------------------------------
// KPIs nacionales
// ----------------------------------------------------------------------
function renderKpis() {
  const regs = datosCompletos.regiones;
  const avg = (key) => regs.reduce((a, r) => a + r[key], 0) / regs.length;
  const max = (key) => regs.reduce((a, r) => r[key] > a.v ? {v: r[key], r: r.region} : a, {v: -Infinity, r: ""});

  const vicNac = datosCompletos.tendencia_nacional_victimizacion.slice(-1)[0].valor;
  const homNac = datosCompletos.tendencia_nacional_homicidios.slice(-1)[0].valor;
  const maxHom = max("homicidios_100k_2023");
  const maxVic = max("victimizacion_2023");

  const kpis = [
    {label: "Victimización nacional", value: `${vicNac.toFixed(1)}%`, color: "rojo"},
    {label: "Homicidios / 100k (nac.)", value: homNac.toFixed(1), color: "rojo"},
    {label: "Región más insegura (vict.)", value: maxVic.r, color: "ambar"},
    {label: "Mayor tasa homicidios", value: `${maxHom.r} (${maxHom.v})`, color: "rojo"},
    {label: "Percepción promedio", value: `${avg("percepcion_inseguridad_2023").toFixed(0)}%`, color: "ambar"},
    {label: "Regiones cubiertas", value: `${regs.length}`, color: "verde"}
  ];

  document.getElementById("kpi-strip").innerHTML = kpis.map(k => `
    <div class="kpi-card ${k.color}">
      <p class="kpi-label">${k.label}</p>
      <p class="kpi-value">${k.value}</p>
    </div>
  `).join("");
}

// ----------------------------------------------------------------------
// Selector de indicador
// ----------------------------------------------------------------------
function renderIndicatorSelector() {
  const cont = document.getElementById("indicator-selector");
  cont.innerHTML = Object.entries(INDICADORES).map(([k, v]) => `
    <button data-key="${k}" class="${k === currentIndicador ? "active" : ""}">${v.label}</button>
  `).join("");
  cont.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => {
      currentIndicador = b.dataset.key;
      cont.querySelectorAll("button").forEach(x => x.classList.toggle("active", x.dataset.key === currentIndicador));
      updateMap();
      renderRanking();
    });
  });
}

// ----------------------------------------------------------------------
// Mapa Leaflet
// ----------------------------------------------------------------------
function initMap() {
  map = L.map("map", { zoomControl: true, scrollWheelZoom: false }).setView([-9.5, -75], 5);

  L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png", {
    attribution: '© OpenStreetMap, © CARTO',
    maxZoom: 12
  }).addTo(map);

  updateMap();
}

function getColor(value, breaks, scale) {
  for (let i = breaks.length - 1; i >= 0; i--) {
    if (value >= breaks[i]) return scale[i];
  }
  return scale[0];
}

function computeBreaks(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const q = p => sorted[Math.floor(sorted.length * p)];
  return [sorted[0], q(0.2), q(0.4), q(0.6), q(0.8)];
}

function updateMap() {
  const ind = INDICADORES[currentIndicador];
  const values = datosCompletos.regiones.map(r => r[currentIndicador]);
  const breaks = computeBreaks(values);

  if (geoLayer) map.removeLayer(geoLayer);

  geoLayer = L.geoJSON(geojsonData, {
    style: (feature) => {
      const name = feature.properties.NOMBDEP;
      const reg = regionesData[name];
      const val = reg ? reg[currentIndicador] : 0;
      return {
        fillColor: getColor(val, breaks, ind.colorScale),
        weight: 1,
        opacity: 1,
        color: "#fff",
        fillOpacity: 0.85
      };
    },
    onEachFeature: (feature, layer) => {
      const name = feature.properties.NOMBDEP;
      const reg = regionesData[name];
      const val = reg ? reg[currentIndicador] : "—";
      const tooltip = `
        <strong>${name}</strong><br/>
        ${ind.short}: <strong>${val}${ind.unidad}</strong><br/>
        <span style="opacity:0.7;font-size:0.75rem">${ind.fuente}</span>
      `;
      layer.bindTooltip(tooltip, { className: "region-tooltip", sticky: true });
      layer.on({
        mouseover: (e) => e.target.setStyle({ weight: 2.5, color: "#111", fillOpacity: 0.95 }),
        mouseout: (e) => geoLayer.resetStyle(e.target)
      });
    }
  }).addTo(map);

  renderLegend(breaks, ind);
}

function renderLegend(breaks, ind) {
  if (legendControl) map.removeControl(legendControl);
  legendControl = L.control({ position: "bottomright" });
  legendControl.onAdd = () => {
    const div = L.DomUtil.create("div", "legend");
    div.innerHTML = `<strong>${ind.short}</strong><br/>`;
    for (let i = 0; i < breaks.length; i++) {
      const v = breaks[i];
      const next = breaks[i + 1];
      div.innerHTML += `<i style="background:${ind.colorScale[i]}"></i> ${v.toFixed(1)}${next ? " &ndash; " + next.toFixed(1) : "+"}<br/>`;
    }
    return div;
  };
  legendControl.addTo(map);
}

// ----------------------------------------------------------------------
// Ranking (Chart.js bar)
// ----------------------------------------------------------------------
function renderRanking() {
  const ind = INDICADORES[currentIndicador];
  const sorted = [...datosCompletos.regiones].sort((a, b) => b[currentIndicador] - a[currentIndicador]);

  document.getElementById("ranking-title").textContent = `${ind.label} — ranking por región`;

  const ctx = document.getElementById("chart-ranking").getContext("2d");
  if (rankingChart) rankingChart.destroy();

  rankingChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: sorted.map(r => r.region),
      datasets: [{
        label: ind.short,
        data: sorted.map(r => r[currentIndicador]),
        backgroundColor: ind.colorScale[3],
        borderColor: ind.colorScale[4],
        borderWidth: 1
      }]
    },
    options: {
      indexAxis: "y",
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (c) => `${c.parsed.x}${ind.unidad}`
          }
        }
      },
      scales: {
        x: { title: { display: true, text: ind.label } }
      }
    }
  });
}

// ----------------------------------------------------------------------
// Tendencias nacionales
// ----------------------------------------------------------------------
function renderTendencias() {
  const optsBase = (titulo) => ({
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: { mode: "index", intersect: false }
    },
    scales: {
      y: { title: { display: true, text: titulo } }
    }
  });

  new Chart(document.getElementById("chart-tendencia-vic"), {
    type: "line",
    data: {
      labels: datosCompletos.tendencia_nacional_victimizacion.map(d => d.anio),
      datasets: [{
        data: datosCompletos.tendencia_nacional_victimizacion.map(d => d.valor),
        borderColor: "#dc2626",
        backgroundColor: "rgba(220, 38, 38, 0.1)",
        fill: true,
        tension: 0.3,
        pointRadius: 4
      }]
    },
    options: optsBase("% víctimas")
  });

  new Chart(document.getElementById("chart-tendencia-hom"), {
    type: "line",
    data: {
      labels: datosCompletos.tendencia_nacional_homicidios.map(d => d.anio),
      datasets: [{
        data: datosCompletos.tendencia_nacional_homicidios.map(d => d.valor),
        borderColor: "#7f1d1d",
        backgroundColor: "rgba(127, 29, 29, 0.1)",
        fill: true,
        tension: 0.3,
        pointRadius: 4
      }]
    },
    options: optsBase("Tasa por 100k")
  });
}

document.addEventListener("DOMContentLoaded", init);
