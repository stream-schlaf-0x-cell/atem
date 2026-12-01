# Atemverlangsamung · experimentelle Vorschau

Freigabe auf `/atem/`: Nach dem Test beginnt die Atemverlangsamung bei 5 statt 4 Sekunden je Atemhälfte und endet bei 11 statt 10. Der geschlossene Aufklapper, 20 Minuten Übergang und mindestens 5 Minuten im Zieltempo bleiben wie in der Vorschau.

Basis: `agent/ui-polish` (`de0c8c3`). Normaler Start: 5,5 : 5,5 Sekunden mit Original-Klangschale. Keine Änderung an Visuals, Mischpult, Presets oder der Oberfläche laufender fester Sitzungen.

1. Zeitplan und Tests: 1:1, ohne Halten; 4–12 Sekunden je Atemhälfte, 5–60 Minuten Übergang und 1–30 Minuten Zieltempo. Standard 4 → 10 Sekunden über 20 Minuten, anschließend 5 Minuten Zieltempo. Sanfte Kurve, neuer Wert pro ganzem Zyklus; Zielzeit beginnt erst beim ersten vollständigen Zielzyklus und endet nach dem Ausatmen.
2. Startmenü: geschlossener Aufklapper nahe den Atemrhythmen. Offen wählt den Zusatzmodus; Schließen behält die Eingaben, kehrt aber in die feste Sitzung zurück. Der vorhandene „Beginnen“-Button startet beide Modi. Stille, Wasser und Original-Klangschale unterstützen den variablen Takt. Rhythmisch gebundene Musik und Takt-Tippen bleiben im festen Modus.
3. Zeitbasis: Pacer, Atembewegung, Drifts und vorgeplante Anschläge folgen dem aktiven Sitzungszeitplan. Beim Verlassen des Vordergrunds, Audio-Unterbrechungen oder einem zu spät erreichten Anschlag pausiert die Sitzung; Fortsetzen ist bewusst und bleibt in derselben Phase. Laden ist abbrechbar. Die gewöhnliche Sitzungsdauer kürzt keinen variablen Zeitplan.
4. Abnahme: Zeitplan und Audio-Grenzen simulieren; im Browser beide Modi, Original-Audio, Abbruch, Fortsetzen und kleine Ansichten testen. `agent/atemverlangsamung` pushen und separat unter `/atem/preview/atemverlangsamung/` ausliefern; die Hauptseite und Pages-Einstellungen nicht ändern.
