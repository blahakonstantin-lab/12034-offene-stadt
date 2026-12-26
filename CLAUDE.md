# 12034 – Offene Stadt

Offene 3D-Stadt am Meer, Ego-Perspektive, im Browser. Reines JavaScript, eigene WebGL-2-Engine, kein Build-Schritt.
Spielen: https://blahakonstantin-lab.github.io/12034-offene-stadt/ (GitHub Pages, baut nach jedem Push auf `main` in etwa einer Minute).

## Umgang

- Deutsch, per du, kurz, ohne Fachwörter, zuerst das Ergebnis. Ehrlich sagen, was nicht getestet ist (zum Beispiel ein echtes iPhone).
- Kleinigkeiten selbst entscheiden. Nur fragen, wenn es Geld kostet, nicht rückgängig geht oder andere betrifft.
- In Etappen arbeiten. Jede muss am iPhone 13 (hoch und quer) und am Laptop laufen, erst dann hochladen.

## Regeln im Spiel

- Marken, Autos, Läden und Namen sind erfunden. Niemand wird verletzt.
- Münzen sind Spielgeld: kein Bezahlformular, keinen Kauf vortäuschen.
- Geheimcodes stehen nur als Prüfsumme in `js/codes.js` (`codeSum`). Die Wörter nie in Dateien, Kommentare oder Commits, die Eingabe zeigt nur Punkte.
- Mieten: 20 Münzen je 10 Sekunden. Probefahrten: 90 Sekunden, drei am Tag, für alles zusammen.
- Online kein freier Chat. Daten anderer Spieler immer prüfen (`netTidy`) und nur als Text zeigen. Protokoll-Listen wie `NCAR` und `NPLANE` nur hinten erweitern.
- Neue Funktionen kommen in die Anleitung (`index.html`, Einstellungen → Anleitung) und in `README.md`. Texte deutsch, per du, freundlich.
- Lizenzhinweise im Spiel und im README bleiben.

## Regeln im Code

- Keine Bibliotheken außer PeerJS. Speicher-Einträge `stadt12034.*` nie umbenennen oder löschen.
- Alle Skripte teilen sich einen Namensraum, Namen dürfen nicht doppelt vorkommen. Die Reihenfolge steht in `index.html`, die erste Zeile jeder Datei in `js/` sagt, wofür sie da ist.
- Netznamen gelten über alle Pakete: ein gleicher Name ersetzt das alte Modell.
- Freie Plätze erst suchen, wenn alle Teile geladen sind: `for (const k in TEILE) await brauch(k)`.

**iPhone (gegen echte Abstürze, nicht zurückdrehen):** `WEBGL_provoking_vertex` auf „erste Ecke“, Eckdaten an 4-Byte-Grenzen, höchstens zwei Grafikprogramme gleichzeitig übersetzen, nichts Schweres vor dem ersten Tippen oder beim schnellen Fliegen laden, Grafikspeicher unter etwa 170 MB.

## Aufbau

- `S` Spielzustand (`S.mode`: title, walk, drive, fly, dive, space, float, ride, fall), `Save` Speicher, `R` Bildaufbau, `W` Stadt.
- Koordinaten in Metern: x Osten, y Norden, z oben. `h = 0` schaut nach Norden, plus dreht links.
- `Acts` Aktionsknopf (der erste Treffer gewinnt), `Grounds` Bodenhöhe, `Areas` Ortsnamen, `ORTE` Ziele, `SHOP` Waren, `SPEC`/`HULLS`/`PLANES` Fahrzeuge, `TEILE` nachladbare Teile (`js/teile.js`), `KEYS` Tastenhinweise, `LEVELS` Grafikstufen (`js/boot.js`).
- Helfer: `goTo(x, y, h)`, `travel(ort)`, `addRect`, `addCirc`, `floorAt`, `toast`, `kaufe(n)`, `simulate(dt)`. Letzter Fehler: `Guard.last`.
- `a/` Modelle und Bilder (klein für Handys in `a/s/`), `css/ui.css` Aussehen, `sw.js` Offline-Liste.

**Bildkette** (`frameEnd` in `js/render.js`): Szene → nasse Straßen (`nassPass`) → Licht und Ecken (`fxPost`) → ruhiges Bild und Bewegungsunschärfe (`filmPass`, `js/film.js`) → Leuchten, Farben. `R.jit` verschiebt jedes Bild um weniger als einen Punkt, nur zwischen `filmStart` und `filmPass`. Der Boden schreibt in den vierten Kanal, wie stark er spiegelt. Neue Körnung in Shadern mit `uJf` würfeln, dann glättet sie sich von selbst. Handys glätten so statt mit MSAA, das spart Speicher.

## Prüfen

```bash
cat $(grep -o 'js/[a-z0-9/]*\.js' index.html) > /tmp/alles.js && node --check /tmp/alles.js
BILDER=/tmp python3 werkzeug/pruef.py     # Bilder: Laptop, Handy quer, Handy hoch. Immer selbst ansehen.
SCHRITTE="const o = ORTE.find(o => o.id === 'hafen'); await ortHolt(o); travel(o); await new Promise(r => setTimeout(r, 1500))" python3 werkzeug/pruef.py
```

`STUFE=low` (mini, low, mid, high) wählt die Grafikstufe, `PORT=8200` erlaubt mehrere Läufe gleichzeitig.

Braucht `pip install playwright` und Chromium (in der Claude-Cloud schon da, nicht neu installieren).
Neue Funktionen mit echten Tipps ganz durchspielen. Neue Modelle baut `werkzeug/paket.py`.

## Hochladen

```bash
python3 werkzeug/sw_liste.py              # nach jeder Änderung, sonst sehen installierte Spiele die alte Fassung
git add -A && git commit -m "Was sich geändert hat" && git push origin main
```

Vorher die geänderten Dateien nach Geheimcodes durchsuchen.

## Offen

- Nicht mit echten Geräten geprüft: Android, iPad, Online zwischen zwei Haushalten.
