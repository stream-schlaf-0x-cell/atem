# Tonglen · V5.2 UI- und Synchronitätsaudit

Stand: 8. September 2026 · Branch `agent/ui-audit`

Ausgangspunkt: `785ecfbe874920130f5530c8a4fbb6640139915f` auf
`agent/v5.2-spatial-classic`. Der ursprüngliche Stand bleibt unter diesem Commit
erhalten. Die produktive `index.html` wird durch die Audit-Vorschau nicht ersetzt.

## Status

Das erste Arbeitspaket ist als separater Prüfstand implementiert. Die Abnahme auf
echten Geräten und das musikalische Gegenhören sind **noch offen**. Der neue
räumliche Renderer, Offline-Pakete, Apple-Apps und HealthKit wurden ausdrücklich
nicht vor dieser Abnahme begonnen.

## Getrennte Testveröffentlichung

Die verifizierte GitHub-Pages-Quelle ist `agent/v5.2-spatial-classic`, Verzeichnis
`/`. Für Gerätetests wird dort ausschließlich `preview/ui-audit/` ergänzt; die
vorhandenen App- und Audiodateien bleiben unverändert. Die Audit-Entwicklung liegt
weiter auf `agent/ui-audit` und wird nicht in die produktive App übernommen.

`scripts/package-audit-preview.cjs` erstellt die zwei Vorschaudateien. Nur Titel,
Startadresse, Manifest und Auflösung relativer Ressourcen unterscheiden sich.
Die Anwendungsskripte werden auf Byte-Gleichheit mit dem geprüften Quellstand
kontrolliert. Audiodateien werden nicht dupliziert. Die Vorschau ist öffentlich,
mit `noindex` markiert und weiterhin onlineabhängig (kein Offline-Release).

Veröffentlichte Testadresse: https://stream-schlaf-0x-cell.github.io/atem/preview/ui-audit/
Auslieferung am 8. September 2026 geprüft: produktive HTML-Datei unverändert,
Vorschau-HTML und Manifest bytegleich zum veröffentlichten Stand (HTTP 200).
Klangschale und beide Yrrpheus-Dateien liefern HTTP 206 für Teilabrufe. Die 32
automatisierten Logiktests sind grün; dies ersetzt keine echten Gerätetests.
Ein bestehendes Homebildschirm-Symbol startet weiterhin die normale App. Für
Standalone-Tests muss die Testadresse separat zum Homebildschirm hinzugefügt
werden. Lautstärke, Qualitäts- und Engine-Präferenz teilen sich wegen derselben
Webdomain den lokalen Speicher mit der normalen App.

## Implementiert

### Musik, Klangschale und Atemführung

- Eindeutige Zustände für Vorbereitung, laufende Sitzung, Synchronisierung,
  Unterbrechung, Fortsetzen und Beenden. Auch während des Ladens ist Abbrechen
  möglich; verspätete Ergebnisse dürfen keine alte Wiedergabe zurückbringen.
- Die zwei Yrrpheus-Tracks verwenden ihre tatsächliche Audioposition als
  Atemzeitbasis. Die feste Kopplung 5/5 bzw. 5,5/5,5 Sekunden wird angezeigt.
  Rhythmusfelder, Rhythmus-Presets und Tapping sind für diese Tracks gesperrt.
- Freie Rhythmus-Presets wechseln nicht mehr nebenbei die Musik. Der große
  Zufallsbutton ist als Kombination aus Visuals und Klang beschriftet; eine
  gewählte feste Komposition bleibt dabei erhalten.
- Klangschalen- und Generatorimpulse werden mit 250 ms Planungsvorlauf auf der
  AudioContext-Zeitachse angesetzt. Der Start hat 150 ms Vorlauf. Verpasste
  Anschläge werden nicht nachgeholt: Die Sitzung pausiert stattdessen sichtbar.
- Pacer und Atemkurve verwenden dieselbe Zeitbasis. Verfügbare Angaben zur
  Audio-Ausgabelatenz werden berücksichtigt; kein zusätzlicher Atem-Tiefpass in
  den beiden Renderern während einer laufenden Sitzung.
- Bei Audio-Unterbrechung, Puffern, Verlassen der Seite oder Wechsel in den
  Hintergrund pausieren Musik und Atemführung. Fortsetzen erfordert einen Tipp.
  Ein normaler Größen-/Orientierungswechsel pausiert die Sitzung nicht.
- Die Sitzungsdauer zählt aktive Transportzeit, nicht die Zeit einer
  Unterbrechung. Alte Klangquellen und geplante Anschläge werden abgeräumt.
- Feste Tracks enden gemeinsam mit der Atemführung. Es gibt dafür vorerst keine
  automatische Wiederholung und keine Änderung des Musiktempos.

### Oberfläche und Bedienung

- Größere Menü-Grifffläche bei weiterhin dezentem sichtbarem Griff; Menü während
  einer Sitzung wieder erreichbar, ohne den Beenden-Button zu überlagern.
- Native, beschriftete Symbolbuttons; Information und Sitzungsabschluss mit
  Fokusbegrenzung, Escape und inaktivem Hintergrund. Versteckte Menüelemente
  bleiben nicht in der Tastaturreihenfolge.
- Scrollbare Information und Dialoge; Formenauswahl und Regler weniger eng.
  Im Hochformat bleiben die bisherigen reduzierten Lab-Funktionen reduziert.
- Der Lautstärkeregler ist auch in der kompakten Ansicht erreichbar. Das
  Farbsymbol öffnet den Farbfader, statt überraschend eine Zufallsfarbe zu setzen.
- Regler verwenden beim Ziehen die tatsächliche 20-px-Daumengeometrie. Ein
  abgebrochener Pointer-Kontakt beendet die Geste zuverlässig; XY auch per
  Pfeiltasten bedienbar (Umschalt für größere Schritte).
- Aktive Zustände und die angezeigten Regler gehören zur gewählten
  Darstellungsart. Classic/Lab bleiben in diesem Audit getrennte Ansichten.
- Der Gestaltungsverlauf enthält Rezept, Farbe, Eckbelegung, XY-Position,
  Darstellungsart und Blickrichtung. Zurück/Vorwärts hält automatische Drifts
  an, damit die wiederhergestellte Mischung nicht sofort weiterwandert. Die
  laufende generative Animation selbst wird nicht zeitlich zurückgespult.
- Deutsche Beschriftungen, Dezimalkommas, konsistente Prozent-/Zykluswerte;
  Komplexitätsminimum in Regler und Anwendung vereinheitlicht.
- Neues Infofeld und eigene Nachspür-Texte statt ungeprüfter Zitatzuordnungen.

### Eng begrenzte Renderfehlerkorrekturen

- Erneutes Aktivieren desselben Renderers setzt keine Zeichenflächen zurück.
- Unveränderte Canvas-Abmessungen leeren nicht erneut den Zeichenpuffer.
- Die Tunnelkamera fährt kontinuierlich vor und zurück, anstatt am Ende einer
  Modulo-Schleife abrupt zurückzuspringen.
- Leistungsstatus überschreibt nicht mehr die Atemanweisung.
- Formen, Lichtkurven, Farbgestaltung, Partikelbudgets und die 14 Familien wurden
  nicht neu gestaltet. Die vollständige räumliche Vereinigung bleibt Paket 2.

## Reproduzierbare Logiktests

Keine zusätzlichen Pakete oder Build-Werkzeuge erforderlich; Node.js 18+:

```sh
node --test tests/ui-audit.test.cjs
git diff --check
```

32 Tests bestanden. Abgedeckt sind Syntax, IDs, Startkonfiguration, feste
Rhythmen, Phasengrenzen über lange Sitzungen, Audioposition, Cue-Planung, Abbruch,
konkurrierende Starts und Fortsetzungen, Track-Ende, Unterbrechungszeit,
Mutationsziele, Verlauf, Dialogzustände, Ziehen, Rotation und Crossfade-Gewichte.
Ein deterministischer 30-fps-Test prüft, dass die abgetasteten Phasenwechsel
höchstens einen Frame nach den geplanten Klangzeitpunkten liegen.

Die Tests führen den Anwendungscode mit vereinfachten DOM-, Uhr-, Audio- und
Renderer-Doubles aus. Sie sind **kein Beleg für reale Bildrate, hörbare
Ausgabelatenz, Browser-Layout oder korrekte GPU-Ausgabe**.

## Noch vor der Abnahme prüfen

1. Original-Klangschale: Start und mindestens zehn Minuten im Vordergrund mit
   Lautsprecher/kabelgebundener Ausgabe; Anschlag und Ein-/Ausatemwechsel
   gegenhören. Ziel: höchstens 50 ms interne Abweichung ohne zunehmenden Versatz.
2. Beide Yrrpheus-Tracks vollständig gegenhören. `phaseOffset: 0` behält den
   bisherigen musikalischen Startanker bei und ist **noch nicht unabhängig
   musikalisch verifiziert**. Die Dateiinformationen melden ungefähr 324,049 s
   und 1245,962 s; das sind keine nachgewiesenen ganzen 10-/11-s-Zykluslängen.
   Deshalb wurde kein nahtloser Loop behauptet oder freigeschaltet. Ein
   lokaler Decodierversuch mit dem Systemwerkzeug scheiterte am Audioformat.
3. Firefox auf dem alten Mac, Chrome/Safari sowie iPad-Safari und
   Homebildschirm-App: Start/Abbruch, App-Wechsel, Audio-Unterbrechung,
   Fortsetzen, Drehen des Geräts, Reglerziehen, Menü/Info/XY und Sitzung beenden.
4. iPhone Hoch-/Querformat, kleine Fenster und vergrößerter Text: keine
   unerreichbaren Bedienelemente, ungewollten Überlagerungen oder Fokusfallen.
5. Alle 14 Formen einzeln und Vierfachmischungen: keine schwarzen Bilder;
   unveränderte Ästhetik mit nun kontinuierlicher Tunnelbewegung. Leistung
   gegen denselben V5.2-Ausgangszustand vergleichen, nicht gegen andere Seeds.

Der Zugriff des Browserwerkzeugs auf die lokale Datei wurde durch dessen
Sicherheitsregel abgewiesen. Es wurden deshalb keine Screenshots oder echten
Browser-/Gerätetests als durchgeführt gewertet und keine Umgehung eingesetzt.

## Grenzen und nächste Meilensteine

- Bluetooth und vom Betriebssystem blockierte Bildausgabe verhindern ein
  universelles Versprechen physisch perfekter Gleichzeitigkeit. Diagnosewerte
  in `app.syncDiagnostics` beschreiben nur die interne Pacer-Zeitbasis.
- Bestehende Audio-Dateien und externe Schriftlinks wurden in diesem Paket
  nicht umgebaut. Vor öffentlicher Offline-Auslieferung müssen unfreigegebene
  Aufnahmen ausgeschlossen und die Rechte der Original-Klangschale belegt sein.
- Erst nach Abnahme: `agent/unified-visuals`, zunächst Licht/Welle als räumliche
  Pilotformen. Danach die übrigen Classic-Familien; wiederum eigene Abnahme.
- Erst anschließend Offline-Veröffentlichung und native Apple-/Health-Arbeit;
  dafür stehen die Klärung eines aktuellen Xcode-Macs und die nativen
  Gerätetests weiterhin aus.
