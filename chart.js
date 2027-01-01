// Chart, Live-Kurs, Countdown
const DAUER = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 };
const chart = LightweightCharts.createChart(feld("chart"), {
  autoSize: true,
  layout: { background: { color: "#111" }, textColor: "#ddd" },
  grid: { vertLines: { color: "#1f222b" }, horzLines: { color: "#1f222b" } },
  crosshair: { mode: 0 }
});
const kerzen = chart.addCandlestickSeries();
const kurve = chart.addLineSeries({ color: "#2962ff", visible: false, priceLineVisible: false, lastValueVisible: false });
const schnitt = chart.addLineSeries({ color: "#f7931a", lineWidth: 1, priceLineVisible: false, lastValueVisible: false });
const volumen = chart.addHistogramSeries({ priceScaleId: "vol", priceFormat: { type: "volume" }, priceLineVisible: false, lastValueVisible: false });
chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });

let daten = [], takt = "1m", wahl = 0, leitung, linien = [];

function kerze(zeit, o, h, l, c, v) {
  const versatz = new Date(zeit).getTimezoneOffset() * 60;
  return { time: zeit / 1000 - versatz, open: +o, high: +h, low: +l, close: +c, vol: +v };
}
const balken = k => ({ time: k.time, value: k.vol, color: k.close >= k.open ? "#26a69a66" : "#ef535066" });
const punkt = k => ({ time: k.time, value: k.close });
const mittel = i => ({ time: daten[i].time, value: daten.slice(i - 49, i + 1).reduce((s, k) => s + k.close, 0) / 50 });
function ohlc(k) {
  if (k) feld("ohlc").textContent = "O " + dollar(k.open) + "  H " + dollar(k.high) + "  T " + dollar(k.low) + "  S " + dollar(k.close);
}

async function laden(intervall) {
  const antwort = await fetch("https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&limit=500&interval=" + intervall);
  if (!antwort.ok) throw new Error(antwort.status);
  return (await antwort.json()).map(k => kerze(k[0], k[1], k[2], k[3], k[4], k[5]));
}

async function zeigen(intervall) {
  const nummer = ++wahl;
  if (leitung) { leitung.onclose = leitung.onmessage = null; leitung.close(); }
  feld("live").textContent = "Lade …";
  try {
    const neu = await laden(intervall);
    if (nummer !== wahl) return;
    daten = neu;
    takt = intervall;
    kerzen.setData(daten);
    kurve.setData(daten.map(punkt));
    volumen.setData(daten.map(balken));
    schnitt.setData(daten.slice(49).map((k, i) => mittel(i + 49)));
    chart.timeScale().applyOptions({ timeVisible: intervall !== "1d" });
    chart.timeScale().scrollToRealTime();
    document.querySelectorAll("[data-iv]").forEach(b => b.classList.toggle("an", b.dataset.iv === intervall));
    live(nummer);
  } catch (fehler) {
    if (nummer !== wahl) return;
    veraltet("Keine Verbindung, neuer Versuch …");
    setTimeout(() => { if (nummer === wahl) zeigen(intervall); }, 5000);
  }
}

let zuletzt = Date.now();

// Alte Kurse sperren, damit man nicht damit handelt
function veraltet(text) {
  kurs = 0;
  feld("live").textContent = text;
  document.querySelectorAll("#info b").forEach(b => b.textContent = "–");
}

// Nach Ruhezustand oder Funkloch neu verbinden
setInterval(() => {
  if (kurs > 0 && Date.now() - zuletzt > 20000) {
    veraltet("Kurs veraltet, verbinde neu …");
    zeigen(takt);
  }
}, 5000);

function live(nummer) {
  leitung = new WebSocket("wss://data-stream.binance.vision/ws/btcusdt@kline_" + takt);
  zuletzt = Date.now();
  leitung.onmessage = nachricht => {
    zuletzt = Date.now();
    const k = JSON.parse(nachricht.data).k;
    const neu = kerze(k.t, k.o, k.h, k.l, k.c, k.v);
    if (daten[daten.length - 1].time === neu.time) daten[daten.length - 1] = neu;
    else daten.push(neu);
    kurs = neu.close;
    kerzen.update(neu);
    kurve.update(punkt(neu));
    volumen.update(balken(neu));
    schnitt.update(mittel(daten.length - 1));
    ohlc(neu);
    document.querySelectorAll("#info b").forEach(b => b.textContent = dollar(kurs));
    feld("live").textContent = "● Live";
    pruefen();
    kontoZeigen();
  };
  leitung.onclose = () => {
    veraltet("Verbindung unterbrochen, neuer Versuch …");
    setTimeout(() => { if (nummer === wahl) zeigen(takt); }, 5000);
  };
}

// Einstieg, Stop und Ziel als Linien
function linienZeigen() {
  linien.forEach(l => kerzen.removePriceLine(l));
  const einstieg = konto.btc > 0 ? konto.kosten * (1 - GEBUEHR) / konto.btc : 0;
  linien = [[einstieg, "#2962ff", "Einstieg"], [konto.sl, "#ef5350", "Stop"], [konto.tp, "#26a69a", "Ziel"]]
    .filter(e => e[0])
    .map(e => kerzen.createPriceLine({ price: e[0], color: e[1], title: e[2] }));
}

// Countdown bis zur nächsten Kerze, unter dem Kurs an der Preisskala
setInterval(() => {
  const uhr = feld("uhr");
  const y = kurs > 0 ? kerzen.priceToCoordinate(kurs) : null;
  if (y === null || !daten.length) { uhr.style.display = "none"; return; }
  const rest = DAUER[takt] - Math.floor(Date.now() / 1000) % DAUER[takt];
  const zwei = x => String(x).padStart(2, "0");
  const h = Math.floor(rest / 3600);
  uhr.textContent = (h ? h + ":" : "") + zwei(Math.floor(rest % 3600 / 60)) + ":" + zwei(rest % 60);
  const k = daten[daten.length - 1];
  uhr.style.background = k.close >= k.open ? "#26a69a" : "#ef5350";
  uhr.style.width = chart.priceScale("right").width() + "px";
  uhr.style.top = (y + 11) + "px";
  uhr.style.display = "block";
}, 250);

const namen = { "1m": "1m", "5m": "5m", "15m": "15m", "1h": "1h", "4h": "4h", "1d": "1T" };
for (const iv in namen) {
  const b = document.createElement("button");
  b.textContent = namen[iv];
  b.dataset.iv = iv;
  b.onclick = () => zeigen(iv);
  feld("intervalle").append(b, " ");
}
let alsLinie = false;
feld("art").onclick = () => {
  alsLinie = !alsLinie;
  kerzen.applyOptions({ visible: !alsLinie });
  kurve.applyOptions({ visible: alsLinie });
};
feld("ma").onclick = () => schnitt.applyOptions({ visible: feld("ma").classList.toggle("an") });

laden("1d").then(d => erklaeren(d)).catch(() => {});
zeigen("1m");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
