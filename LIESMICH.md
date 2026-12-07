# Mein Rauhnächte Ritual

Eine Web-App, die durch die Sperrnächte (Nächte vom 8./9. bis 19./20. Dezember), die Rauhnächte (25. Dezember bis 5. Januar) und den Abschluss am 6. Januar begleitet. Geschrieben wird im eigenen Buch. Die App merkt sich nur die Antworten im Check-in und die Häkchen, und zwar lokal auf dem jeweiligen Handy. Es gibt keine Konten, kein Tracking und keine Daten auf einem Server.

## Auf Vercel veröffentlichen

Die App ist eine reine statische Seite. Sie braucht keinen Build-Schritt und keine Einstellungen.

**Weg 1: über GitHub**
1. Lege ein neues Repository an und lade den ganzen Ordner hoch.
2. Wähle in Vercel „Add New“, dann „Project“, und importiere das Repository.
3. Bei „Framework Preset“ wählst du „Other“. Alles andere bleibt leer. Dann klickst du auf „Deploy“.

**Weg 2: ohne GitHub**
1. Öffne im Terminal diesen Ordner.
2. Gib `npx vercel` ein und folge den Fragen.
3. Mit `npx vercel --prod` wird die Seite veröffentlicht.

**Geheimer Link:** Gib dem Projekt einen Namen, den niemand errät, zum Beispiel `rauhnaechte-k7m2q`. Die Adresse lautet dann `rauhnaechte-k7m2q.vercel.app`. Suchmaschinen nehmen die Seite nicht auf. Dafür sorgen `robots.txt`, das `noindex`-Tag und ein Header in `vercel.json`.

## Testen mit einem anderen Datum

Hänge `?datum=2026-12-27` an die Adresse, dann verhält sich die App wie an diesem Tag. Das Datum bleibt gesetzt, bis du den Tab schließt.

Beispiele:
- `?datum=2026-12-07` zeigt die Zeit vor dem Start mit Countdown.
- `?datum=2026-12-11` zeigt die 3. Sperrnacht.
- `?datum=2026-12-27` zeigt die 3. Rauhnacht.
- `?datum=2027-01-06` zeigt Integration und Danke.

Die App rechnet das Jahr selbst aus. Sie funktioniert also auch in den kommenden Jahren ohne Änderung.

## Texte ändern

Alle Texte der Nächte, Rituale, Meditationen, Integration und Danke stehen in `content.js`. Diese Datei ist aus dem Dokument „Rauhnächte-App, alle Inhalte“ erzeugt. Kleine Änderungen kannst du direkt in `content.js` machen.

Einige Texte stehen direkt in `app.js`:
- die Anleitung der 13 Wünsche
- der Bereich Wissen
- die Fragen im Check-in

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Gerüst der Seite |
| `styles.css` | Gestaltung, Design B |
| `app.js` | Screens, Datumslogik, Check-in, Häkchen |
| `content.js` | Alle Inhalte aus dem Dokument |
| `img/` | Fotos und App-Symbol |
| `fonts/` | Urbanist (Überschriften), Jost (Text), Marcellus (Zahlen), Italiana (Logo), jeweils mit Lizenz (OFL) |
| `sw.js` | Offline-Speicher: Nach dem ersten Öffnen läuft die App auch ohne Netz |
| `manifest.webmanifest` | Damit sich die App auf den Startbildschirm legen lässt |
| `vercel.json`, `robots.txt` | Kein Eintrag in Suchmaschinen |
