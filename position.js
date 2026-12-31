// Positions-Schild im Chart und Meldung nach jeder Order
const schild = document.createElement("div");
schild.id = "schild";
schild.innerHTML = '<span id="smenge"></span> <b id="sgv"></b> <button id="sraus">✕ Raus</button><small id="sinfo"></small>';
const toast = document.createElement("div");
toast.id = "toast";
feld("rahmen").append(schild, toast);
feld("sraus").onclick = () => { verkaufen(); schild.style.display = "none"; };

setInterval(() => {
  if (!(konto.btc > 0 && kurs > 0)) return void (schild.style.display = "none");
  const einstieg = konto.kosten * (1 - GEBUEHR) / konto.btc;
  const gewinn = konto.btc * kurs - konto.kosten;
  const prozent = gewinn / konto.kosten * 100;
  const y = kerzen.priceToCoordinate(einstieg);
  const hoehe = feld("rahmen").clientHeight;
  feld("smenge").textContent = konto.btc.toFixed(5) + " BTC";
  feld("sgv").textContent = (gewinn >= 0 ? "+" : "") + dollar(gewinn) + " (" + prozent.toFixed(2) + " %)";
  feld("sinfo").textContent = "Ohne Verlust raus ab " + dollar(konto.kosten / (konto.btc * (1 - GEBUEHR))) +
    (konto.tp ? " · Ziel " + dollar(konto.tp) : "") + (konto.sl ? " · Stop " + dollar(konto.sl) : "");
  schild.style.borderColor = gewinn >= 0 ? "#26a69a" : "#ef5350";
  feld("sgv").style.color = gewinn >= 0 ? "#26a69a" : "#ef5350";
  // Am Einstiegskurs, aber immer im sichtbaren Bereich
  schild.style.top = Math.min(Math.max(y === null ? 100 : y - 20, 100), hoehe - 90) + "px";
  schild.style.right = chart.priceScale("right").width() + 8 + "px";
  schild.style.display = "block";
}, 250);

const altNotieren = notieren;
let toastZeit;
notieren = (art, menge) => {
  altNotieren(art, menge);
  toast.textContent = "✓ Order ausgeführt: " + art + " " + menge.toFixed(5) + " BTC zu " + dollar(kurs);
  toast.style.display = "block";
  clearTimeout(toastZeit);
  toastZeit = setTimeout(() => { toast.style.display = "none"; }, 5000);
};
