# Kleine UI-Politur · 27. November 2026

Branch `agent/ui-polish`, direkt auf dem vorherigen Live-Commit `a760d04`.
Der verworfene Branch `agent/atem-simple` wurde lokal und auf GitHub gelöscht.
`archive/live-before-simplify-2026-11-27` bleibt unverändert als Rückkehrpunkt.

## Bewusst unverändert

Visual-Code, eingebettetes Three.js, Geräte-/Qualitätsprofile, Shader,
Formfamilien und Rezeptbereiche sowie der kuratierte Rezeptgenerator sind
bytegleich zum alten Live-Stand. Dasselbe gilt für den Audio-Controller.
Keine gedrosselten neuen Detailprofile und keine neu zusammengesetzten Shader.
Der bestehende kombinierte 14-Formen-Editor nutzt weiterhin seine bewährte
interne Darstellung; ein technischer Renderer-Merge wurde nicht vorgenommen.

## Geändert

- Startmenü behält Beginnen, Atemrhythmen, individuelle Zeiten, Musik/Upload
  und Sitzungsdauer. Die Visual-Presetblöcke und beiden Visual-/Tonglen-Knöpfe
  stehen dort nicht mehr. Kein neuer Begrüßungssatz.
- Stift und XY-Schalter bleiben direkt erreichbar; der Stift ist auch mobil
  sichtbar. Zusätzliche Regler, Standardsets und Mutationsziele sind im Editor
  unter Erweitert, ohne ihre bestehende Wirkung zu ändern.
- Der alte mobile CSS-Widerspruch, der individuelle Zeiten trotz geöffnetem
  Aufklapper versteckte, ist beseitigt. Native Aufklapper behalten die Leertaste.
- Zufälliger Start mit vorhandenen kuratierten Rezepten; Original-Klangschale;
  beide Drifts eingeschaltet mit jeweils sieben Atemzyklen.
- Die öffentliche Zufallsfunktion nutzt dieselben 14 Formen statt eines
  zusätzlichen alten Sechs-Modi-Pfads. Musik wird nicht randomisiert.

## Nachweise

`node --test tests/ui-polish.test.cjs`: sechs Prüfungen einschließlich
Identitätsschutz für Grafik, Rezeptgenerator und Audio.
`tests/ui-polish.browser.cjs`: echte Chrome-Bedienung in 390×844, 1024×768
und 1440×900; gespeicherte Canvas-Auswahl; Zeitregler, Stift, Mutieren,
erweiterte Werkzeuge und XY-Ziehen. Beginnen ist in neun Ansichten
(einschließlich 320×240, 640×200 und großer Schrift) sichtbar und anklickbar.
Der vorhandene Rückfall ohne WebGL wird separat geprüft.
`tests/firefox-ui.cjs`: installierter Firefox 161 auf diesem Intel-Mac,
mit unabhängigem temporären Profil, gemeinsamer Formenauswahl und Startmenü.

100.000 untersuchte Startauswahlen: je Familie 7,029–7,261 Prozent;
Erwartung rund 7,143 Prozent. Keine feste Startfamilie. Wiederholungen bleiben
bei einer echten unabhängigen Zufallsauswahl möglich.

Chrome nutzt auf diesem headless Testrechner ausdrücklich Software-Grafik.
Dies ersetzt weder einen physischen iPhone-/iPad-Test noch beweist es eine
universelle Bildfrequenz. Die früheren FPS-/Detailänderungen wurden gerade
nicht übernommen, um den bewährten visuellen Stand zu erhalten.

## Veröffentlichung

Die Hauptadresse `https://stream-schlaf-0x-cell.github.io/atem/` verwendet
`agent/ui-polish`. Der ausgelieferte App-Stand `7eef863` wurde exakt mit der
lokalen Datei verglichen. Alle drei Chrome-Bedienläufe, neun Startbutton-Layouts
und der native Firefox-Test bestehen auch direkt an dieser Hauptadresse.
Die beiden früheren Vorschauen sind unverändert erreichbar; Klangschale und
beide Yrrpheus-Dateien beantworten Byte-Range-Anfragen mit HTTP 206.
