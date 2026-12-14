# Website-Wartung: ZeTT Gesunde Arbeit

## Aufbau

- `index.html` enthält die Startseite, FAQ, ERGOthek-Informationen und den Quellenbereich.
- `checkup.html` enthält Auswahl, Fragen, Auswertung und Druckansicht.
- `scripts/site-config.js` steuert Check-Zeiten, ERGOthek-Ziel und die optionale Broschüre.
- `scripts/checkup-data.js` ist die gemeinsame Quelle für beide Checkvarianten: Fragen, Antwortoptionen, Zusatzfragen, Empfehlungen, Produkte und Quellen.
- `scripts/checkup.js` enthält Fragenfluss, Arbeitsspeicherzustand, Auswertung und PDF-Druck.
- `styles/site.css` und `styles/checkup.css` enthalten die responsive Gestaltung und Druckregeln.
- `.github/tests/checkup-smoke-test.html` führt die Browser-Regressionstests aus. Die Datei muss über einen lokalen HTTP-Server geöffnet werden, damit die eingebetteten Seiten und Assets dieselbe Herkunft verwenden.

Die Schnellcheck-Reihenfolge ist in `CHECKUP_DATA.quickQuestionIds` definiert. Fragen-IDs bleiben stabil; sichtbare Nummern werden anhand der jeweiligen Variante berechnet. Beim Vertiefen werden nur die fünf fehlenden Hauptfragen fortlaufend nummeriert; Zusatzfragen zählen nicht als Hauptfragen. Antworten, Arbeitskontext, Notizen und Maßnahmenplan bleiben ausschließlich im JavaScript-Arbeitsspeicher. Bitte keine Antwortdaten in URLs, Cookies oder Webspeichern ergänzen.

Die Auswertung trennt positive, teilweise erfüllte, verbesserungswürdige, nicht beurteilbare und nicht zutreffende Antworten. Nicht gestellte oder übersprungene Zusatzfragen bleiben davon getrennt. `shortLabel` liefert die kompakten Bezeichnungen für Ergebnisbereiche; die vollständigen Fragen stehen weiterhin in der Antwortübersicht. Ursachenspezifische Empfehlungen liegen unter `causeRecommendations` in `scripts/checkup-data.js` und werden in `buildActions()` anhand der ausgewählten Zusatzantworten kombiniert. Hilfsmittel nur bei einem konkreten Bedarf zuordnen. Der ausführliche Maßnahmenplan verwendet die getrennten Felder `action`, `support`, `dueDate`, `successCriterion` und `reviewDate`; alle Änderungen bleiben flüchtig.

Die vorhandenen Arbeitsplatz-Illustrationen in `images/01_...png` bis `images/10_...png` werden im neuen Check nicht eingeblendet. Sie enthalten unter anderem starre Abstands- und Zeitvorgaben sowie pauschale Gesundheits- und Produktivitätsaussagen, die nicht zur aktualisierten, bewusst nicht-diagnostischen Einordnung passen. Die Prüfhilfen stehen deshalb als kurze, situationsbezogene Texte direkt bei den Fragen. Illustrationen erst nach fachlicher Überarbeitung ihrer Aussagen wieder einsetzen.

## Praxisbroschüre aktivieren

Die Broschüre ist absichtlich deaktiviert, bis die echten Dateien und ein gültiger Online-Link vorliegen. Erwartete Dateien:

- Titelbild: `assets/broschuere/gesund-und-ergonomisch-am-bueroarbeitsplatz-cover.jpg`
- PDF: `assets/broschuere/gesund-und-ergonomisch-am-bueroarbeitsplatz.pdf`
- Online-Ausgabe: gültige HTTPS-Adresse

Erst wenn alle drei Ressourcen geprüft und eingecheckt sind, `brochure.enabled` in `scripts/site-config.js` auf `true` setzen und `brochure.onlineUrl` mit der bestätigten Adresse befüllen. `coverPath` und `pdfPath` müssen auf die tatsächlich vorhandenen Dateien zeigen. Die Startseite und die Check-Auswertung blenden die Broschüre anhand dieser Konfiguration ein.

## Produkt- und Quellenpflege

ERGOthek-Hilfsmittel und ihre vorhandenen Produktlinks stehen zentral in `scripts/checkup-data.js` unter `products`. Nur bestätigte Shop-Artikel verlinken; die angezeigten Bezeichnungen bleiben neutral. Zuordnungen zu Antworten werden in `getProductIds()` in `scripts/checkup.js` vorgenommen und auf drei Hilfsmittel begrenzt. Vor einer neuen Zuordnung zuerst Einstellungen und Arbeitsorganisation berücksichtigen und anschließend begründen, warum genau dieses Hilfsmittel ausprobiert werden kann.

Die Quellen sind im selben Datensatz unter `sources` hinterlegt und werden auf der Startseite sowie in der Auswertung ausgegeben. Änderungen an den wissenschaftlichen Aussagen müssen mit der Originalquelle abgeglichen werden. Arbeitsschutzanforderungen, wissenschaftliche Ergebnisse und praktische Empfehlungen nicht gleichsetzen.

## Lokale Prüfung

1. Repository-Wurzel mit einem lokalen statischen HTTP-Server bereitstellen.
2. `.github/tests/checkup-smoke-test.html` im Browser öffnen und sicherstellen, dass alle Tests bestanden sind. Die Suite prüft beide Modi, Vertiefung und Rückwärtsnavigation, Ursachenempfehlungen, Planfelder, Datenschutz, Anker und interne Links, grundlegende Beschriftungen sowie horizontale Überläufe bei 320, 375, 390, 430, 768, 1024, 1366, 1440 und 1920 Pixeln.
3. Beide Modi, die Vertiefung, geöffnete Ergebnisbereiche, den Maßnahmenplan und die Druckansicht zusätzlich visuell kontrollieren. Die automatisierten Barrierefreiheitstests sind kein vollständiges WCAG-Audit.
4. Vor einer Veröffentlichung Broschüren- und externe Produktlinks prüfen.

Das Projekt benötigt keinen Build-Schritt. JavaScript-Dateien können zusätzlich mit `node --check` geprüft werden.

## Rechtliche Hinweise

Der Footer verlinkt auf die offiziellen Seiten des ZeTT und der Friedrich-Schiller-Universität Jena. Beide HTTPS-Ziele wurden bei der letzten Prüfung mit HTTP 200 erreicht. Rechtstexte werden nicht lokal kopiert oder verändert.
