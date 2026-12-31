// Übungskonto: nur Spielgeld
const GEBUEHR = 0.001;
const START = () => ({ bargeld: 10000, btc: 0, kosten: 0, verlauf: [] });
let konto = START();
let kurs = 0;
try { konto = JSON.parse(localStorage.getItem("uebungskonto")) || konto; } catch (e) {}
// Konto aus der alten Version: Einsatz nachtragen
if (konto.btc > 0 && !konto.kosten) konto.kosten = 10000 - konto.bargeld;

const feld = id => document.getElementById(id);
const dollar = x => x.toLocaleString("de-DE", { style: "currency", currency: "USD" });
const melden = text => { feld("meldung").textContent = text; };
const speichern = () => { try { localStorage.setItem("uebungskonto", JSON.stringify(konto)); } catch (e) {} };
feld("sl").value = konto.sl || "";
feld("tp").value = konto.tp || "";

function kontoZeigen() {
  if (!(kurs > 0)) return;
  linienZeigen();
  const gesamt = konto.bargeld + konto.btc * kurs;
  const gewinn = konto.btc * kurs - konto.kosten;
  feld("auftrag").textContent = "Stop: " + (konto.sl ? dollar(konto.sl) : "keiner") + " · Ziel: " + (konto.tp ? dollar(konto.tp) : "keines");
  if (regelDrueber !== null) {
    const hat = konto.btc > 0;
    feld("signal").textContent = "Übungsregel (50 Tage): " +
      (regelDrueber ? (hat ? "Halten" : "Kaufen") : (hat ? "Verkaufen" : "Abwarten")) + ". Liegt oft falsch.";
  }
  const farbig = (id, x) => {
    feld(id).textContent = (x > 0 ? "+" : "") + dollar(x);
    feld(id).style.color = x > 0.005 ? "#26a69a" : x < -0.005 ? "#ef5350" : "";
  };
  farbig("unreal", gewinn);
  farbig("real", konto.bargeld + konto.kosten - 10000);
  feld("kapitalstand").textContent = dollar(gesamt);
  feld("frei").textContent = dollar(konto.bargeld);
  feld("pos").textContent = konto.btc > 0
    ? "BTC/USD · Long · " + konto.btc.toFixed(6) + " BTC · Einstieg " + dollar(konto.kosten * (1 - GEBUEHR) / konto.btc) + " · Jetzt " + dollar(kurs)
    : "Keine offene Position.";
  feld("verlauf").innerText = konto.verlauf.length ? konto.verlauf.slice().reverse().join("\n") : "Noch keine Trades.";
}

function notieren(art, menge) {
  konto.verlauf.push(new Date().toLocaleString("de-DE") + ": " + art + " " + menge.toFixed(6) + " BTC zu " + dollar(kurs));
  speichern();
  kontoZeigen();
}

function kaufen() {
  const betrag = Number(feld("betrag").value);
  if (!(kurs > 0)) return melden("Noch kein Live-Kurs.");
  if (!(betrag > 0 && betrag <= konto.bargeld)) return melden("Betrag muss über 0 und höchstens dein Bargeld sein.");
  const menge = betrag * (1 - GEBUEHR) / kurs;
  konto.bargeld -= betrag;
  konto.kosten += betrag;
  konto.btc += menge;
  melden("Gekauft (Spielgeld).");
  notieren("Kauf", menge);
}

function verkaufen() {
  if (!(kurs > 0 && konto.btc > 0)) return melden("Du hast keine Bitcoin zum Verkaufen.");
  const menge = konto.btc;
  konto.bargeld += menge * kurs * (1 - GEBUEHR);
  konto.btc = konto.kosten = konto.sl = konto.tp = 0;
  feld("sl").value = feld("tp").value = "";
  melden("Alles verkauft (Spielgeld).");
  notieren("Verkauf", menge);
}

function setzen() {
  const sl = Number(feld("sl").value), tp = Number(feld("tp").value);
  if (!(kurs > 0 && konto.btc > 0)) return melden("Kauf zuerst.");
  if (sl && !(sl > 0 && sl < kurs)) return melden("Stop-Loss muss unter dem Kurs liegen.");
  if (tp && !(tp > kurs)) return melden("Take-Profit muss über dem Kurs liegen.");
  konto.sl = sl;
  konto.tp = tp;
  speichern();
  melden("Gespeichert. Wirkt nur, solange die Seite offen ist.");
  kontoZeigen();
}

function pruefen() {
  if (!(konto.btc > 0)) return;
  const grund = konto.sl && kurs <= konto.sl ? "Stop-Loss" : konto.tp && kurs >= konto.tp ? "Take-Profit" : "";
  if (grund) { verkaufen(); melden(grund + " erreicht: verkauft."); }
}

const reiter = verlauf => {
  feld("verlauf").hidden = !verlauf;
  feld("pos").hidden = verlauf;
  feld("tabver").classList.toggle("an", verlauf);
  feld("tabpos").classList.toggle("an", !verlauf);
};
feld("tabpos").onclick = () => reiter(false);
feld("tabver").onclick = () => reiter(true);
feld("kaufen").onclick = kaufen;
feld("verkaufen").onclick = verkaufen;
feld("setzen").onclick = setzen;
feld("neu").onclick = () => {
  if (!confirm("Übungskonto wirklich zurücksetzen?")) return;
  konto = START();
  speichern();
  kontoZeigen();
};
