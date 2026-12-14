# Der Pokerschein – Regeln für Claude Code

Browser-Lernspiel im Stil der Führerschein-Theorieprüfung für No-Limit Texas Hold'em
(Vorbereitung auf einen privaten Turnier-Pokerabend). Vollständiges Konzept:
[docs/Pokerschein-Konzept.md](docs/Pokerschein-Konzept.md) – bei Unklarheiten dort nachlesen.

## Arbeitsweise
- Phasen aus Konzept-Abschnitt 8 **der Reihe nach** abarbeiten und **nach jeder Phase anhalten**, damit der Nutzer testen kann.
- Stand: alle Phasen 1–6 umgesetzt (Fundament; Fragebogen/Lernmodus/Validierung; Prüfung/Ampel/Fehlertraining; Trainingsplatz; Grafik/Urkunde/Abzeichen; Ausbau: 276 Fragen, Final-Table-Prüfung, Turnier-Briefing, Export/Import).
- Nach jeder Phase: committen und auf `main` pushen – GitHub Actions testet, validiert und veröffentlicht auf https://quilmes2780.github.io/pokerschein/.

## Harte Regeln
1. **Karten immer im Code rendern (SVG), nie als Bild.** Keine generierten Kartenbilder, auch nicht von Higgsfield.
   Higgsfield nur für Atmosphäre (Titelbild, Filz, Kartenrückseite, Chips, Maskottchen, Abzeichen) – ohne lesbare Karten, Zahlen oder Text. Texte werden im Code darübergelegt.
2. **Jede Frage mit Karten muss das Validierungsskript bestehen** (`npm run validate`, Logik in `src/data/validate.ts`): richtige Antwort = Ergebnis des Evaluators, keine doppelten Karten. Läuft vor jedem Build und als Test – schlägt sonst fehl.
3. **Inhalte auf Deutsch** (Fragen, Erklärungen, UI). Code-Bezeichner dürfen englisch sein.
4. **Keine erfundenen Wahrscheinlichkeiten oder Push/Fold-Tabellen.** Zahlen nachrechnen (exakte Aufzählung oder Monte-Carlo ≥ 200.000 Durchläufe, per Unit-Test abgesichert) oder als Faustregel formulieren („in der Regel", „meist"). Ranges nur als grobe Kategorien.
5. Regelfragen richten sich nach **TDA-Regeln**; wo Heimrunden oft abweichen, sagt die Erklärung das („Am Heimtisch oft anders – vorher absprechen").
6. Hand-Bewertung ist eine **eigene, getestete Implementierung** (`src/engine/evaluator.ts`) – keine ungeprüfte Fremdbibliothek. Änderungen daran nur mit grünen Tests inkl. Häufigkeitstest.

## Fachliche Kernregeln (Prüfungslogik)
- Jede 5-Punkte-Frage ist eine Showdown-Fehler-Frage (`showdownError: true`, Konzept 1.1); Ausnahmen nur bei den Startfragen aus Konzept 5.
- Fehlerpunkte je Frage 2–5: 5 = Handwertigkeit/Showdown/zwingende Setzregeln · 4 = Wahrscheinlichkeiten, Pot Odds, Turnier-Kernwissen · 3 = Strategie, Position · 2 = Begriffe, Etikette.
- **Bestanden = Fehlerpunkte ≤ 10 UND weniger als zwei falsche Showdown-Fehler-Fragen (`showdownError`).**
- Eine Frage zählt nur als richtig, wenn genau die richtigen Kästchen angekreuzt sind.
- Prüfungssimulation: 30 Fragen (20 Grundstoff, 10 Klasse T), Kapitel 2 und 4 mit je mindestens 4 Fragen.
- Lernmodus: Erklärung erscheint nie vor der eigenen Antwort.
- Fachbegriff-Erläuterungen: Glossar `src/data/glossary.ts` (deutsch, max. 2 Sätze, keine Quoten), Anzeige über `GlossaryText`. Vor dem Abgeben nur im Fragetext und ohne die gefragten Begriffe (`targetedTerms`: Anführungszeichen, Tags, Kapitel 12, „Was ist …/Welche Aussagen …“, `glossaryOff` je Frage); Antworten und Erklärung erst nach dem Abgeben. Neue Fragen darauf prüfen, dass keine Erläuterung die Antwort verrät.
- Bei jeder Abfrage neu mischen (`src/exam/shuffle.ts`): Antworten von Ankreuzfragen immer (Bewertung über die gemischte Fassung); Fragen im Lernmodus, Briefing und innerhalb Grundstoff/Klasse T der Prüfung. Fehlertraining (Leitner-Reihenfolge) und Final Table (Turnierablauf) behalten die Fragenreihenfolge.
- Logik in `src/exam/exam.ts` (`evaluateExam`, `selectExamQuestions`); unbeantwortet = falsch. Testfälle in `tests/exam.test.ts` müssen grün bleiben.
- Ampel/Leitner in `src/state/progress.ts`: falsch → rot (Fach 1), richtig → ein Fach weiter; neu + richtig → gelb; grün = 2× in Folge richtig. Fehlertraining = Fach 1 + 2.

## Fragen schreiben (Konzept 3.3, 5.13)
- JSON je Kapitel unter `src/data/questions/`, ID `KK-NNN` (Kapitelnummer als Präfix).
- Kartennotation: Rang `2–9 T J Q K A` + Farbe `s h d c` (z. B. `Ah Kd`).
- Falsche Antworten plausibel (typische Anfängerfehler), höchstens eine humorvolle Option pro 20 Fragen.
- Erklärung: **warum** richtig, ggf. warum der häufigste Fehler falsch ist; max. 4 Sätze, optional Praxistipp.
- „Wer gewinnt?"-Fragen (Board + `villain`-Hände): jede Antwort bekommt `result` (Spielernummer 1-basiert oder `"split"`); der Validator vergleicht mit dem Evaluator.
- Tischfragen nach dem Positionsnamen: `table.ask = "position"`, Sitze im Uhrzeigersinn, SB links vom Button (`src/engine/positions.ts`).
- Jede Zahl in Frage/Erklärung (Prozent, Quote, Kombinationen) bekommt einen Beleg in `tests/probabilities.test.ts` (exakt mit `exactEquity`/`choose` oder Monte-Carlo ≥ 200.000). „Je nach Farben"-Spannen über alle Farbvarianten prüfen.

## Trainingsplatz (Konzept 4)
- Generatoren in `src/generators/` (Liste in `index.ts`), seedbar über `Rng`. Erklärungen aus Bausteinen, nur nachgerechnete Werte.
- Jede generierte Aufgabe muss `validateQuestions(qs, { generated: true })` bestehen; `tests/generators.test.ts` prüft 1.000 Aufgaben je Generator und Stufe.
- Nachrechenbare Zahlen bekommen ein `check`-Feld (outs, pot-odds, stack-bb, m-ratio, hand-class), das der Validator unabhängig prüft.
- Neue Fragetypen: `pick-cards` (alle gleichwertigen Lösungen in `solutions`, Validator vergleicht mit `allBestFives`), `order` mit `itemCards` (Validator prüft streng absteigende Stärke).
- Trainingsplatz zählt nichts: kein Einfluss auf Ampel und Prüfungsstatistik.

## Ausbau (Phase 6)
- Katalog: `tests/questions.test.ts` sichert Zielumfang (250–300, je Kapitel ≥ 20, Kapitel 2 und 4 ≥ 30) und Typen-Mix. Zahlenbelege je Kapitelpaar in `tests/belege-*.test.ts`.
- Antwortkarten (`answers[].cards`) dürfen nicht auf Board oder Hero liegen (Validator).
- Final-Table-Prüfung (`#/final-table`, `src/screens/FinalTableScreen.tsx`): 10 Szenariofragen in `src/data/finaltable.json` (IDs 08-9NN/09-9NN, Klasse T, je ein Phasen-Tag `phase-…`), feste Reihenfolge; freigeschaltet nach bestandener Simulation; bestanden bei ≤ 8 Fehlerpunkten (`FINAL_TABLE_RULES`). Ergebnisse in `progress.finalTables`, zählen nicht für Ampel/Urkunde, bringen das Abzeichen „Final Table“.
- Turnier-Briefing (`#/briefing`): Logik in `src/briefing/houseRules.ts` (Stack in BB, M-Ratio, Push-or-Fold-Faustregel ab 15 BB, Bubble, Preisgeld), Fragen B-NN müssen den Validator bestehen (`tests/briefing.test.ts`, 500 Zufallsregeln). Hausregeln in localStorage `pokerschein.houserules.v1`.
- Export/Import: `exportProgress`/`importProgress` in `src/state/progress.ts` (Datei mit `app: "pokerschein"`, `exportVersion: 1`, optional Urkunden-Name), UI in den Einstellungen; Import ersetzt nach Rückfrage.

## Grafik (Konzept 6)
- Higgsfield-Bilder als WebP in `public/assets/`, Pfade nur über `asset()` aus `src/assets.ts` (BASE_URL, wegen GitHub-Pages-Unterordner). Vor dem Einbau prüfen: keine Kartenvorderseiten, keine Ziffern, kein Text.
- Maskottchen „Fahrlehrer-Croupier": `src/components/Mascot.tsx` (neutral/happy/sad), kurze Kommentare ohne erfundene Zahlen.
- Abzeichen werden nur aus dem Lernstand abgeleitet (`src/state/badges.ts`, Tests in `tests/badges.test.ts`); Namen kommen aus dem Code.
- Urkunde (`#/urkunde`, `src/screens/Certificate.tsx`): Canvas mit Higgsfield-Hintergrund, alle Texte im Code; beste bestandene Prüfung; PNG-Download und Drucken.

## Technik
- Vite + React + TypeScript, Vitest. Kein Backend; Fortschritt in `localStorage` (mit try/catch), Export/Import als JSON.
- `npm run dev` – App (Hash-Routen `#/`, `#/lernen`, `#/lernen/3`, `#/pruefung`, `#/fehlertraining`, `#/trainingsplatz`, `#/trainingsplatz/<generator>/<stufe>`, `#/urkunde`, `#/final-table`, `#/briefing`, `#/kartentest`) · `npm test` – alle Tests · `npm run validate` – Fragen prüfen · `npm run build` – Validierung + Typprüfung + Build.
- Engine: `src/engine/cards.ts` (Kartenmodell, Parser, Deck, seedbares Mischen), `src/engine/evaluator.ts`
  (`evaluateBest`, `compareHands`, `determineWinners`, `allBestFives`, `describeHand`), `src/engine/equity.ts`
  (`scoreBest` schnell und gegen `evaluateBest` getestet, `exactEquity`, `monteCarloEquity`, `countOuts`).
- Fragen: Schema `src/data/types.ts`, Bewertung `src/exam/grading.ts`, Prüfungsbogen `src/components/QuestionSheet.tsx`.
- Karten-Komponente: `src/components/PlayingCard.tsx` (SVG, optional vierfarbig, `aria-label` wie „Herz-Ass", Einflug-Animation abschaltbar und bei `prefers-reduced-motion` aus).
- Barrierefreiheit: Tastaturbedienung (1–9 kreuzt an, Enter gibt ab/weiter), ausreichende Kontraste, Animationen abschaltbar.
