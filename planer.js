// Übungsplan: Richtung nach fester Regel, Größe nach deinen Zahlen
let plan = null;
feld("guthaben").value = Math.floor(konto.bargeld);

feld("rechne").onclick = () => {
  const guthaben = +feld("guthaben").value, verlust = +feld("verlust").value, ziel = +feld("ziel").value;
  const aus = feld("plan");
  plan = null;
  feld("starten").hidden = true;
  if (!(kurs > 0 && daten.length)) return void (aus.textContent = "Bitte kurz warten, der Kurs lädt noch.");
  if (!(guthaben > 0 && verlust > 0 && verlust < guthaben && ziel > 0))
    return void (aus.textContent = "Alle Werte über 0 eingeben. Der Verlust muss kleiner als das Guthaben sein.");

  // Stopp-Abstand: mindestens 1 %, bei starken Schwankungen mehr
  const spanne = daten.slice(-50).reduce((s, x) => s + x.high - x.low, 0) / 50;
  const abstand = Math.max(0.01, 3 * spanne / kurs);
  const f = (1 - GEBUEHR) ** 2; // Gebühr beim Kauf und Verkauf
  const betrag = Math.min(guthaben, verlust / (1 - f * (1 - abstand)));
  const minus = betrag * (1 - f * (1 - abstand));
  const plusAbstand = (betrag + ziel) / (betrag * f) - 1;
  plan = { betrag, abstand, plusAbstand };

  const rat = regelDrueber === null ? "Regel lädt noch" :
    regelDrueber ? "KAUFEN" : konto.btc > 0 ? "VERKAUFEN" : "ABWARTEN";
  aus.innerText = "Übungsregel sagt: " + rat +
    "\n\nWenn du übst:\nKaufen für " + dollar(betrag) +
    "\nStop-Loss bei " + dollar(kurs * (1 - abstand)) + " (Verlust etwa " + dollar(minus) + ")" +
    "\nTake-Profit bei " + dollar(kurs * (1 + plusAbstand)) + " (Gewinn etwa " + dollar(ziel) + ")" +
    "\nDafür muss der Kurs " + (plusAbstand * 100).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " % steigen." +
    (plusAbstand > 3 * abstand ? "\nDein Ziel ist sehr weit weg und wird eher selten erreicht." : "") +
    "\n\nNiemand weiß, wohin der Kurs geht. Die Regel liegt oft falsch.";
  feld("starten").hidden = false;
};

feld("starten").onclick = () => {
  if (!plan) return;
  if (konto.btc > 0) return melden("Du hast schon eine Position. Verkaufe sie zuerst (roter Knopf).");
  if (plan.betrag > konto.bargeld) return melden("So viel Spielgeld ist nicht auf dem Übungskonto.");
  feld("betrag").value = plan.betrag.toFixed(2);
  kaufen();
  feld("sl").value = (kurs * (1 - plan.abstand)).toFixed(2);
  feld("tp").value = (kurs * (1 + plan.plusAbstand)).toFixed(2);
  setzen();
  feld("starten").hidden = true;
};
