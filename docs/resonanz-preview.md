# Resonanz testen / Test the experiment

Die [Resonanz-Vorschau auf GitHub Pages](https://stream-schlaf-0x-cell.github.io/atem/preview/resonanz/) enthält 35 Formen. Die [Hauptseite](https://stream-schlaf-0x-cell.github.io/atem/) behält ihre 14 Formen. Zum Mischen den Stift öffnen und über dem Formenfeld **Lichtströme** wählen. Im XY-Pad lässt sich jede Form mit jeder anderen kombinieren.

**[Vier Strömungen im Wechsel · Explore a four-way mix](https://stream-schlaf-0x-cell.github.io/atem/preview/resonanz/?studie=mix)** — eine langsame Runde in sieben Atemzyklen. Die Einzellinks laden ein festes Motiv ohne automatischen Farb- oder Formwechsel. Der normale Start bleibt zufällig.

| Studie · Study | Licht und Bewegung |
|---|---|
| [Flüssigglas · Liquid Glass](https://stream-schlaf-0x-cell.github.io/atem/preview/resonanz/?studie=glas) | Wandernde Reflexe auf einer transparenten Haut |
| [Tiefsee · Deep Current](https://stream-schlaf-0x-cell.github.io/atem/preview/resonanz/?studie=tiefsee) | Drei aufsteigende und sich kreuzende Lichtbahnen |
| [Polarlicht · Polar Light](https://stream-schlaf-0x-cell.github.io/atem/preview/resonanz/?studie=polarlicht) | Ein gefalteter Lichtsaum mit senkrechten Schleiern |
| [Interferenz · Interference](https://stream-schlaf-0x-cell.github.io/atem/preview/resonanz/?studie=interferenz) | Knoten zwischen zwei wandernden Wellenquellen |
| [Sternennebel · Nebula](https://stream-schlaf-0x-cell.github.io/atem/preview/resonanz/?studie=sternennebel) | Gasschichten um einen dunklen Zwischenraum |

Die beiden früheren Studien [Gezeitenhaut](https://stream-schlaf-0x-cell.github.io/atem/preview/resonanz/?studie=seide) und [Thermik](https://stream-schlaf-0x-cell.github.io/atem/preview/resonanz/?studie=strom) bleiben separat abrufbar. Hintergrund: [Lichtströme](lichtstroeme.md), [Masterplan](superpowers/specs/2026-12-08-atem-resonanz.md), [Kontaktbogen der früheren 16 Entwürfe](resonanz-formen.png).

**Vom Branch auf dem eigenen Rechner:** Branch auschecken oder als ZIP laden und entpacken. Im Ordner mit der `index.html` ausführen:

```sh
node scripts/serve-resonanz.cjs
```

[Lokal öffnen](http://localhost:4173/). Kein Installieren von Paketen, keine Anmeldung, keine Uploads. Der optionale Server ist nur auf diesem Rechner erreichbar und liefert ausschließlich die für die Vorschau aufgelisteten Dateien, nicht das Repository. Fürs Mikrofon ist die lokale Vorschau oder eine selbst kontrollierte HTTPS-Seite gedacht. Eine einfache HTTP-Adresse im WLAN reicht auf einem anderen Gerät dafür nicht. Auch ohne Mikrofon reagieren die Formen auf in der App abgespielte Musik und lokal ausgewählte Dateien. Die Vorschau fragt erst nach dem Mikrofon, wenn du es ausdrücklich als Quelle wählst.

**English:** [Open the preview](https://stream-schlaf-0x-cell.github.io/atem/preview/resonanz/) or run the branch locally with the command above. Choose **English** in the info panel. Select **Begin** for the usual session. Use the pencil to explore shapes; the XY pad blends four of them. Under **Music response**, choose app music, a local file or a microphone you explicitly enable. The shape can follow a beat without changing your breath. A separate control can link a free, even rhythm to the beat. Tracks composed for a fixed pace and gradual slowing keep their own timing.

## What this preview includes

- The existing **Forum** and **Tenor Sans** Latin webfonts are served locally. Unmodified WOFF2 from Google Fonts [Forum](https://fonts.gstatic.com/s/forum/v19/6aey4Ky-Vb8Ew8IROpI43XnS.woff2) and [Tenor Sans](https://fonts.gstatic.com/s/tenorsans/v21/bx6ANxqUneKx06UkIXISn3V4Ck-L2qM.woff2). The respective original [Forum license](../assets/type/Forum-OFL.txt) and [Tenor Sans license](../assets/type/Tenor-Sans-OFL.txt) are included. Upstream license revision: `google/fonts@1179807583d55291a13604e30b6affd988d08bb4`.
- Both **Yrrpheus** recordings are the creator's own compositions, as confirmed for this project: *Coherence 5* (5 seconds each way) and *Coherence 5.5* (5.5 each way). Artist and work titles are not translated.
- The inherited original singing bowl and water loop are kept for device testing. Matching catalogue records are [mttvn's bowl](https://pixabay.com/sound-effects/musical-e-flat-tibetan-singing-bowl-struck-38746/) and [floraphonic's water loop](https://pixabay.com/sound-effects/nature-flowing-water-loop-1-183953/). Names and durations are not a licence receipt for the exact MP3s. Before a wider release, retain evidence for those files or use a documented replacement; the bowl creator also lists a [CC0 original](https://freesound.org/people/mttvn/sounds/535950/).
- Unverified third-party music is not in this preview server's allowlist. That is not a takedown of material in historical Git commits or previously published URLs. The branch does not claim audited offline installation, proven device-wide frame rates, or system-wide music capture on iOS.

The two inherited cue files are byte-for-byte unchanged from the existing public app (present since `1b509c2`); the experiment adds no recordings. The catalogue entries above list the [Pixabay Content License](https://pixabay.com/service/license-summary/). The local singing bowl is 12.576 s, SHA-256 `340a114666ee096e0260436aae2ded54ef7ab17ba8aecb385e7a83829e2f348d`; the water is 180.976 s, SHA-256 `dcb373fd67873546b2da53fd3e26e9008a63728efa3cc15a24f27893f74c1236`. These fingerprints identify the tested files, not a licence certificate. Do not package them for a wider release until the source of the exact recordings is confirmed or an authorised replacement is agreed.

## Earlier measurements (before Light currents)

Chrome, software WebGL (SwiftShader), identical seed, palette and XY position, with drive off. Each sample covers 6.2 seconds after 2.2 seconds of warm-up. These short bench runs compare identical workloads; they are **not measurements on a real iPad or a 2014 Mac**.

| Fixture | Live baseline: four existing shapes | Experiment: same four | Experiment: four new surfaces |
|---|---:|---:|---:|
| 1024 × 768 tablet viewport | 26.7 fps | 25.5 fps | 28.2 fps |
| 844 × 390, 4× CPU slowdown | 25.6 fps | 28.2 fps | 29.4 fps |

For the weak fixture the 95th-percentile inter-frame intervals were 62.2, 44.9 and 34.8 ms respectively; the tablet fixture measured 49.1, 56.3 and 57.1 ms. The experiment is not uniformly faster. To repeat with a local Playwright/Chrome installation, run `ATEM_BENCH=1 ATEM_BENCH_WARMUP=2200 ATEM_BENCH_MS=6200 node tests/adaptive.browser.cjs`. Set `ATEM_BENCH_REF=8459f50` for the live baseline or `ATEM_BENCH_FAMILIES=14,19,22,27` for the new mix. Real Safari/iPhone, M2 iPad, Android and the older Intel Mac remain device acceptance checks.
