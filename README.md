# 12034 – Offene Stadt

Eine offene 3D-Stadt am Meer im Jahr 12034, gespielt aus der Ego-Perspektive. Alles läuft direkt im
Browser, ohne Installation, auf dem Handy und am Computer.

## ▶ Jetzt spielen: https://blahakonstantin-lab.github.io/12034-offene-stadt/

![Die Stadt am Abend](bilder/stadt.jpg)

## Was du machen kannst

- **Zu Fuß durch die Stadt:** Strand, Hotels, Hochhäuser, ein Park am Kanal, eine Magnetbahn
- **Fahren:** jedes geparkte Auto, dazu Motorräder, Roller, Motorboote und Jetskis
- **Das Raketenauto:** 800 km/h schnell, hebt auch ab. Es ist mit einem Geheimcode gesichert.
- **Fliegen:** Flugzeuge auf der Flughafeninsel, Gleiter und UFOs
- **Raketenplatz:** Rakete starten und zuschauen oder selbst mitfliegen
- **Weltall:** Raumstation, Ringstation, UFO-Station und der Mond mit Mondauto
- **Hub-Tore:** Geh oder fahr hindurch und du bist in einem anderen Stadtteil
- **Missionen:** fertige Lieferungen oder eigene, bei denen du Fracht, Ziel, Zeit und Polizei selbst einstellst

| | |
| --- | --- |
| ![Hub-Tor im Kanalpark](bilder/tor.jpg) | ![Mit dem UFO über der Stadt](bilder/ufo.jpg) |
| ![Raketenstart](bilder/rakete.jpg) | ![Die UFO-Station](bilder/all.jpg) |

## Steuerung am Computer

Klick einmal ins Bild, dann reagieren Maus und Tasten.

| Taste | Zu Fuß | Im Auto | Fliegen |
| --- | --- | --- | --- |
| **W A S D** | gehen | Gas, Bremse, lenken | vorwärts, bremsen, Kurven |
| **Umschalt** | laufen | Rakete (Raketenauto) | Rakete (Raketenauto) |
| **Leertaste** | springen | Handbremse | steigen |
| **C** | | Kamera | sinken |
| **E** | einsteigen, benutzen | reparieren | Autopilot, landen |
| **F** | | aussteigen | aussteigen |
| **G** | | abheben (Raketenauto) | landen (Raketenauto) |
| **V** | | Kamera | Kamera |

**M** öffnet die Karte, **P** oder **Esc** das Menü, **T** blendet die Tastenliste ein und aus.
Ein Gamepad geht auch.

## Steuerung auf dem Handy

Links gehen, rechts umsehen. Im Auto lenkst du mit den zwei Pfeilen links, rechts sind Gas und Bremse.
Die ganze Anleitung steht im Spiel unter **Einstellungen → Anleitung**.

## Wenn etwas nicht klappt

- **Das Spiel lädt lange:** Beim ersten Mal werden etwa 20 MB geladen, der Rest folgt während des Spielens.
- **Es ruckelt oder stürzt ab:** Stell unter **Einstellungen** die Grafik auf „Flüssig“.
- **Es startet gar nicht:** Das Spiel braucht WebGL 2. Nimm einen aktuellen Browser (Chrome, Edge, Firefox oder Safari).
- **Die Seite zeigt 404:** Dann ist GitHub Pages noch nicht eingeschaltet: *Settings → Pages → Branch: main, / (root) → Save*.

## Auf dem eigenen Rechner starten

Die Seite braucht einen kleinen Webserver, ein Doppelklick auf `index.html` reicht nicht:

```
git clone https://github.com/blahakonstantin-lab/12034-offene-stadt
cd 12034-offene-stadt
python3 -m http.server 8000
```

Dann im Browser `http://localhost:8000` öffnen.

## Technik

Reines JavaScript mit einer eigenen WebGL-2-Engine, ohne Bibliotheken und ohne Build-Schritt.
Gebäude, Autos, Menschen und Flugzeuge sind eigene Modelle, Marken und Namen sind erfunden.

| Ordner | Inhalt |
| --- | --- |
| `js/` | Spiel und Engine, der Start ist in `js/boot.js` |
| `a/` | Modelle, Licht und Texturen |
| `css/`, `f/` | Aussehen der Menüs und Schriften |

## Fremde Teile

Schriften: [Sofia Sans](https://github.com/lettersoup/Sofia-Sans), Copyright 2019 The Sofia Sans Project
Authors, unter der SIL Open Font License 1.1. Der Lizenztext steht in `f/OFL.txt`.
