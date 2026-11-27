# UI-Politur ohne neue Visuals

Verbindliche Grundlage ist die vorherige tatsächlich veröffentlichte Hauptseite,
Commit `a760d04`. Der Nutzer hat die direkte Umsetzung und Veröffentlichung beauftragt.

- Renderer, Shader, Formfamilien, Rezeptbereiche, Leuchtstärke, GPU- und
  Qualitätsprofile sowie Audio bleiben unverändert. Kein neuer Szenenumbau.
- Startmenü: Beginnen, Atemrhythmen, individuelle Zeiten, Audio/Musik,
  Upload und Sitzungsdauer. Keine Begrüßungszeile, Visual-Presets,
  Visuals-erkunden-Schaltfläche oder Tonglen-Schaltfläche in diesem Menü.
- Stift und XY-Schalter bleiben direkt erreichbar, einschließlich Smartphone.
- Gemeinsamer Editor für die vorhandenen 14 Formen. Drei Grundregler sichtbar;
  die übrigen Regler, Standardsets und Mutationsziele unter Erweitert.
  Die vorhandene kombinierte Darstellung bleibt intern unverändert.
- Vorhandene kuratierte Zufallsrezepte beim Laden, Original-Klangschale,
  beide Drifts eingeschaltet mit sieben Atemzyklen. Keine zufällige Musik.
- Eigenständiger Branch `agent/ui-polish`; alte Sicherung unverändert erhalten,
  verworfenen Branch löschen, normalen öffentlichen Einstieg aktualisieren.

## Vorgehen

Ein erneuter Umbau des verworfenen Branches wurde ausdrücklich ausgeschlossen.
Stattdessen ein kleiner Patch auf dem ursprünglichen Live-Stand. Ein echter
technischer Renderer-Merge und neue Performance-/Detailprofile sind nicht Teil
dieser Korrektur; sie würden die geforderte Bildtreue erneut gefährden.
