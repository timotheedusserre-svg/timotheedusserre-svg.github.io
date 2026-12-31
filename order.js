// Order-Fenster (nur Spielgeld)
let seite = "kauf", art = "markt";
const zahl = id => Number(feld(id).value);
const kaufSeite = () => seite === "kauf";
const orderKurs = () => art === "limit" ? zahl("limit") : kurs;

function orderZeigen() {
  if (feld("order").hidden) return;
  const p = zahl("anteil"), preis = orderKurs();
  const btc = kaufSeite() ? (preis > 0 ? konto.bargeld * p / 100 * (1 - GEBUEHR) / preis : 0) : konto.btc * p / 100;
  feld("sverkauf").className = kaufSeite() ? "" : "rot";
  feld("skauf").className = kaufSeite() ? "blau" : "";
  feld("amarkt").className = art === "markt" ? "an" : "";
  feld("alimit").className = art === "limit" ? "an" : "";
  feld("limitfeld").hidden = art !== "limit";
  feld("ausstiege").hidden = !kaufSeite() || art === "limit";
  feld("prozentwert").textContent = p + " % " + (kaufSeite() ? "vom Guthaben (" + dollar(konto.bargeld * p / 100) + ")" : "deiner Position");
  feld("senden").className = kaufSeite() ? "blau" : "rot";
  feld("senden").textContent = (kaufSeite() ? "Kauf " : "Verkauf ") + btc.toFixed(6) + " BTC " + (art === "limit" ? "LIMIT" : "MARKT");
}

function oeffnen(neueSeite) {
  seite = neueSeite;
  feld("order").hidden = false;
  if (!zahl("limit") && kurs > 0) feld("limit").value = kurs.toFixed(2);
  feld("ordertext").textContent = "";
  orderZeigen();
}

// Führt einen Kauf oder Verkauf zum aktuellen Kurs aus
function handeln(s, anteil) {
  if (s === "kauf") {
    const betrag = konto.bargeld * anteil / 100;
    if (!(betrag > 0)) return false;
    const menge = betrag * (1 - GEBUEHR) / kurs;
    konto.bargeld -= betrag;
    konto.kosten += betrag;
    konto.btc += menge;
    notieren("Kauf", menge);
  } else {
    const menge = konto.btc * anteil / 100;
    if (!(menge > 0)) return false;
    konto.bargeld += menge * kurs * (1 - GEBUEHR);
    konto.kosten *= 1 - anteil / 100;
    konto.btc -= menge;
    if (anteil >= 100) konto.btc = konto.kosten = konto.sl = konto.tp = 0;
    notieren("Verkauf", menge);
  }
  return true;
}

function senden() {
  const p = zahl("anteil"), sagen = t => { feld("ordertext").textContent = t; };
  if (!(kurs > 0)) return sagen("Der Kurs lädt noch.");
  if (kaufSeite() ? !(konto.bargeld > 0) : !(konto.btc > 0)) return sagen(kaufSeite() ? "Kein Spielgeld frei." : "Du hast keine Bitcoin zum Verkaufen.");
  if (art === "limit") {
    const l = zahl("limit");
    if (!(l > 0) || (kaufSeite() ? l >= kurs : l <= kurs))
      return sagen(kaufSeite() ? "Kauf-Limit muss unter dem Kurs liegen." : "Verkauf-Limit muss über dem Kurs liegen.");
    konto.limit = { seite, preis: l, anteil: p };
    speichern();
    limitZeigen();
    return sagen("Limit-Order wartet. Sie wirkt nur, solange die Seite offen ist.");
  }
  const sl = kaufSeite() && feld("slan").checked ? zahl("osl") : 0;
  const tp = kaufSeite() && feld("tpan").checked ? zahl("otp") : 0;
  if (kaufSeite() && ((feld("slan").checked && !(sl > 0 && sl < kurs)) || (feld("tpan").checked && !(tp > kurs))))
    return sagen("Stop-Loss muss unter, Take-Profit über dem Kurs liegen.");
  handeln(seite, p);
  if (sl) konto.sl = sl;
  if (tp) konto.tp = tp;
  feld("sl").value = konto.sl || "";
  feld("tp").value = konto.tp || "";
  speichern();
  kontoZeigen();
  feld("order").hidden = true;
}

function limitZeigen() {
  const l = konto.limit;
  feld("wartend").hidden = !l;
  if (l) feld("wartend").textContent = "Wartende Order: " + l.seite + " " + l.anteil + " % bei " + dollar(l.preis) + " ✕ (antippen zum Löschen)";
}

const altPruefen = pruefen;
pruefen = () => {
  altPruefen();
  const l = konto.limit;
  if (l && (l.seite === "kauf" ? kurs <= l.preis : kurs >= l.preis)) {
    delete konto.limit;
    handeln(l.seite, l.anteil);
    speichern();
  }
  limitZeigen();
  orderZeigen();
};

feld("kaufen").onclick = () => oeffnen("kauf");
feld("verkaufen").onclick = () => oeffnen("verkauf");
feld("skauf").onclick = () => oeffnen("kauf");
feld("sverkauf").onclick = () => oeffnen("verkauf");
feld("amarkt").onclick = () => { art = "markt"; orderZeigen(); };
feld("alimit").onclick = () => { art = "limit"; orderZeigen(); };
feld("anteil").oninput = feld("limit").oninput = orderZeigen;
feld("zu").onclick = () => { feld("order").hidden = true; };
feld("senden").onclick = senden;
feld("wartend").onclick = () => { delete konto.limit; speichern(); limitZeigen(); };
feld("tpan").onchange = () => { if (!zahl("otp") && kurs > 0) feld("otp").value = (kurs * 1.02).toFixed(2); };
feld("slan").onchange = () => { if (!zahl("osl") && kurs > 0) feld("osl").value = (kurs * 0.99).toFixed(2); };
