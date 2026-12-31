// Erklärungen, Regeltest, Risikorechner
let regelDrueber = null;
    function erklaeren(daten) {
      // Nur abgeschlossene Tage auswerten (die letzte Kerze läuft noch)
      const kurse = daten.slice(0, -1).map(k => k.close);
      const zahl = x => x.toLocaleString("de-DE", { maximumFractionDigits: 1 });

      const schnitt = kurse.slice(-50).reduce((a, b) => a + b, 0) / 50;
      const abstand = (kurse[kurse.length - 1] / schnitt - 1) * 100;
      regelDrueber = abstand > 0;
      document.getElementById("trend").textContent =
        "Trend: Der letzte Tagesschluss liegt " + zahl(Math.abs(abstand)) + " % " +
        (abstand >= 0 ? "über" : "unter") + " dem 50-Tage-Durchschnitt.";

      // RSI über 14 Tage (nach Wilder)
      let plus = 0, minus = 0;
      for (let i = 1; i < kurse.length; i++) {
        const d = kurse[i] - kurse[i - 1];
        const n = Math.min(i, 14);
        plus = (plus * (n - 1) + Math.max(d, 0)) / n;
        minus = (minus * (n - 1) + Math.max(-d, 0)) / n;
      }
      const rsi = 100 - 100 / (1 + plus / minus);
      let text = "im mittleren Bereich.";
      if (rsi > 70) text = "hoch: Der Kurs ist zuletzt stark gestiegen.";
      if (rsi < 30) text = "niedrig: Der Kurs ist zuletzt stark gefallen.";
      document.getElementById("rsi").textContent =
        "RSI (0 bis 100): " + zahl(rsi) + ", das ist " + text;

      let bewegung = 0;
      for (let i = kurse.length - 30; i < kurse.length; i++) {
        bewegung += Math.abs(kurse[i] / kurse[i - 1] - 1);
      }
      document.getElementById("schwankung").textContent =
        "Schwankung: In den letzten 30 Tagen hat sich der Kurs im Schnitt um " +
        zahl(bewegung / 30 * 100) + " % pro Tag bewegt.";
    }
    function simulieren(kurse) {
      const gebuehr = 0.001;
      const neu = () => ({ wert: 1, hoch: 1, minus: 0 });
      const regel = neu(), halten = neu();
      halten.wert = 1 - gebuehr;
      let investiert = false, wechsel = 0;
      const merken = k => {
        k.hoch = Math.max(k.hoch, k.wert);
        k.minus = Math.max(k.minus, 1 - k.wert / k.hoch);
      };
      for (let i = 49; i < kurse.length - 1; i++) {
        const schnitt = kurse.slice(i - 49, i + 1).reduce((a, b) => a + b, 0) / 50;
        const drin = kurse[i] > schnitt;
        if (drin !== investiert) {
          regel.wert *= 1 - gebuehr;
          investiert = drin;
          wechsel++;
        }
        // Die Entscheidung von heute wirkt erst auf die Bewegung bis morgen
        const faktor = kurse[i + 1] / kurse[i];
        if (investiert) regel.wert *= faktor;
        halten.wert *= faktor;
        merken(regel);
        merken(halten);
      }
      return { regel, halten, wechsel, tage: kurse.length - 50 };
    }

    async function testen() {
      const feld = document.getElementById("test");
      try {
        const antwort = await fetch("https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=1000");
        if (!antwort.ok) throw new Error(antwort.status);
        const kurse = (await antwort.json()).slice(0, -1).map(k => Number(k[4]));
        const e = simulieren(kurse);
        const zahl = x => x.toLocaleString("de-DE", { maximumFractionDigits: 0 });
        const zeile = (name, k) => name + ": aus 1.000 $ wurden " + zahl(k.wert * 1000) +
          " $. Größter Rückgang zwischendurch: " + zahl(k.minus * 100) + " %.";
        feld.innerText = "Zeitraum: " + e.tage + " Tage, " + e.wechsel + " Käufe und Verkäufe.\n" +
          zeile("Mit der Regel", e.regel) + "\n" + zeile("Einfach gehalten", e.halten);
      } catch (fehler) {
        feld.textContent = "Test konnte nicht geladen werden. Bitte Seite neu laden.";
      }
    }
testen();

