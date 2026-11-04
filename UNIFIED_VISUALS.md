# Tonglen · gemeinsamer räumlicher Visual Lab

Experimenteller Branch: `agent/unified-visuals` · 8. September 2026

## Einstieg vom 4. November 2026

„Beginnen“ steht nun in einer eigenen angehefteten Startleiste vor der Menü-Kopfzeile. Damit
bleibt die Hauptaktion beim Öffnen und beim Scrollen sichtbar, einschließlich
kleiner eingebetteter Fenster. Der bisherige Button mit seiner bestehenden
Start-/Abbruch-/Fortsetzen-Steuerung wird lediglich verschoben; die Presets
bleiben verfügbar. Beim Laden ist die Original-Klangschale ausdrücklich gesetzt;
Visual-Zufall verändert den Klang nicht mehr. Dieselben Einstiegskorrekturen
werden an der von „Atmen“ verwendeten Hauptadresse auf dem bisherigen V5.2-Stand
veröffentlicht. Der Browser-Prüfstand `tests/start-button-layout.cjs` prüft
Sichtbarkeit und Trefferfläche auf Smartphones, Tablets, Desktop und in Iframes.

Abnahme am 4. November: Hauptseite und Unified-Vorschau liefern die neuen Dateien
exakt aus. Der Browser-Test besteht mit installiertem Chrome in allen neun
Konfigurationen je Adresse: 320×480, 390×844, 844×390, 768×1024, 1024×768,
1440×900, Einbettungen 320×240 und 640×200 sowie 375×667 mit 200 Prozent
Schriftgröße. Geprüft werden Öffnen und Scrollen, der Original-Klangschalen-
Standard und der Erhalt des gewählten Klangs beim Visual-Zufall. Dies sind
Browserprüfungen mit diesen Fenstergrößen, keine erneute native iPad-Abnahme.
Die 40 bestehenden Logiktests bestehen ebenfalls.

## Rückkehrpunkt und Umfang

Ausgangspunkt ist der geprüfte Audit-Stand, ergänzt um die Menü-/Zeitanzeige-
Korrektur (`f113db5` auf `agent/ui-audit`). Die öffentliche App und die bereits
veröffentlichte Audit-Testadresse werden durch diesen Branch nicht verändert.
`UI_AUDIT.md` dokumentiert weiterhin den vorherigen, getrennten Audit-Schritt.

Der räumliche App-Kern bleibt in `index.html`, einschließlich der vorhandenen
Three.js-Bibliothek. Keine neuen Abhängigkeiten, kein Build-Framework und keine
Änderung der Audio-Sitzungssteuerung. Health und Offline-Pakete bleiben spätere
Arbeitspakete.

## Menüfix

Die laufende Zeitanzeige wird beim Öffnen des Startmenüs in dessen Kopfzeile
eingehängt. Beim Schließen kehrt derselbe Knoten an seinen bisherigen Platz
zurück. Keine zweite Uhr, keine Timer-Neustarts. Zeit, Menügriff und
Zufallsbutton besitzen getrennte Plätze. Beim Scrollen bleibt die eigene
Startleiste angeheftet, auch wenn das Fenster für die gesamte Kopfzeile zu klein ist.

## Classic wird tatsächlich räumlich

Alle 14 Familien werden in derselben WebGL-Szene mit derselben Perspektivkamera,
demselben Szenenobjekt für Rotation und derselben Audio-/Atemzeitbasis gerendert.
In dieser Ansicht ist der alte Canvas-Renderer inaktiv und unsichtbar.

Die acht Lab-Familien behalten ihre bisherigen Partikelgeometrien. Die sechs
Classic-Familien bestehen nun aus echten parametrisierbaren Meshes:

| Familie | Räumliche Umsetzung |
| --- | --- |
| Nebel | Weich leuchtende, gekrümmte und tiefengestaffelte Nebelflächen |
| Licht | Geschlossenes leuchtendes Ellipsoid, vom flacheren Volumen bis zur Kugelform |
| Welle | Bestehende konzentrische Wellenbänder mit Tiefenstaffelung und sanfter Krümmung |
| Linien | Geschlossene röhrenförmige Blütenkonturen im Raum |
| Leere | Hohler, leuchtender Torus mit bewusst freier Mitte |
| Aura | Zwei weich leuchtende Volumenschalen |

Es werden keine Screenshots des Classic-Canvas auf flache Karten geklebt.
Der Nebel verwendet eine einmal berechnete Textur auf gekrümmter Geometrie;
das spart laufende CPU-Arbeit und ist kein zweiter animierter Canvas-Renderer.
Alle neuen Meshes sind von beiden Seiten sichtbar und folgen der echten
gemeinsamen Maus-/Fingerdrehung.

## Gemeinsame Bedienung

- Formenauswahl erhält sämtliche globalen Regler und den Seed. Sie wählt wie
  bisher die linke obere XY-Ecke und fährt diese an.
- Form, Bewegung, Tiefe, Licht, Komplexität, Atmosphäre, Rotation, Atem-Reaktion,
  Farbvarianz und Chaos wirken auf die gesamte räumliche Mischung.
- Die Wirkung ist familiengerecht begrenzt: Licht ist bei Chaos null glatt;
  die Eigenunruhe von Welle bleibt im engen Bereich von vier bis acht Prozent.
- Für alle 14 Familien gibt es ein ruhiges Standardset. Standardsets setzen die
  Visual-Regler bewusst zurück; die gewöhnliche Formenauswahl tut dies nicht.
- Bewegung verändert die Eigenbewegung, nicht die gemeinsame automatische
  Drehgeschwindigkeit. Rotation bleibt bipolar mit echtem Stillstand in der Mitte.
- Das XY-Pad mischt über Deckkraft. Doppelte Familien werden zusammengefasst,
  ohne ihre Helligkeit zu vervierfachen. Die Classic-Geometrien werden beim
  Ziehen nicht verformt, neu erzeugt oder durch Partikel ersetzt.
- Kleine Partikelmischanteile werden nicht mehr bei 2,5 Prozent abgeschnitten.
  Auch Partikelkerne und Glühen folgen jetzt vollständig dem Mischgewicht.

## Aufwand und Rückfall

Mesh-Puffer entstehen einmal beim Start; nicht pro Frame und nicht beim
Verschieben des Pads. Technische Segmentzahlen richten sich nach der bestehenden
Geräteklasse. Familienüberblendungen ändern nur Gewichte und Sichtbarkeit.
Die vorhandene adaptive Partikelqualität bleibt erhalten.

Die vereinfachte 2D-Ansicht bleibt ausdrücklich als Rückfall verfügbar, bis die
räumliche Version auf echten Geräten abgenommen ist. Sie ist nicht Teil des
räumlichen Mixes. Classic-Eckbelegungen bleiben beim Wechsel erhalten; Lab-
Familien werden im Rückfall auf verwandte einfache Formen abgebildet.
Shaderfehler lösen einen sichtbaren Rückfall aus statt unbemerkt weiterzulaufen.

## Prüfstand und ehrliche Grenzen

Separate Testadresse: https://stream-schlaf-0x-cell.github.io/atem/preview/unified-visuals/

Das Testpaket wird mit `scripts/package-audit-preview.cjs OUTPUT_DIRECTORY
unified-visuals` erzeugt. Der App-Code bleibt dabei bytegleich; nur Basisadresse,
Titel und Manifest werden für die separate Vorschau angepasst. Der vollständige
Git-Baumvergleich der Veröffentlichung bestätigt, dass alle 18 vorhandenen Dateien
(einschließlich normaler App und Audit-Vorschau) unverändert bleiben. Ergänzt
werden ausschließlich die HTML-Datei und das Manifest unter `preview/unified-visuals/`.

Für den iPad-Homebildschirm diese Testadresse separat hinzufügen („Tonglen
Spatial“). Bestehende App-Symbole bleiben bei ihren bisherigen Adressen. Wie
die Audit-Vorschau benötigt auch dieses Experiment noch Internet.

`node --test tests/ui-audit.test.cjs` prüft sowohl die Audit-Regressionen als auch
die neue Szenen-/Mischlogik. **40 Tests bestanden**, ebenso `git diff --check`.
Die Geometrietests verwenden die tatsächlich in der
HTML eingebettete Three.js-Bibliothek: Meshes, Indizes, gemeinsame Uniforms,
alle 14 Auswahlen und Standardsets, reine Classic-Szenen, doppelte Ecken,
kleinste Mischanteile sowie Rückfall und Rückkehr.

Diese Tests sind **keine GPU- oder Bildschirmprüfung**. Shaderkompilierung im
jeweiligen Browser, ästhetische Gleichwertigkeit, Leuchtstärke, Perspektive,
Bildfrequenz und der Menüfix auf dem echten iPad müssen noch geprüft werden.
Insbesondere eine pauschale 30-/60-fps-Garantie lässt sich daraus nicht ableiten.

Nächste Abnahme: Licht und Welle zunächst pur, jeweils rotieren und Tiefe sowie
Atem-Reaktion prüfen. Danach Licht × Blüte, Welle × Kathedrale und eine Mischung
aus vier verschiedenen Classic-/Lab-Familien. Erst nach dieser visuellen Abnahme
soll der separate alte Renderer entfernt werden.
