# Der Pokerschein – Regeln für Claude Code

Browser-Lernspiel im Stil der Führerschein-Theorieprüfung für No-Limit Texas Hold'em
(Vorbereitung auf einen privaten Turnier-Pokerabend). Vollständiges Konzept:
[docs/Pokerschein-Konzept.md](docs/Pokerschein-Konzept.md) – bei Unklarheiten dort nachlesen.

## Arbeitsweise
- Phasen aus Konzept-Abschnitt 8 **der Reihe nach** abarbeiten und **nach jeder Phase anhalten**, damit der Nutzer testen kann.
- Stand: Phase 1 (Fundament) umgesetzt.

## Harte Regeln
1. **Karten immer im Code rendern (SVG), nie als Bild.** Keine generierten Kartenbilder, auch nicht von Higgsfield.
   Higgsfield nur für Atmosphäre (Titelbild, Filz, Kartenrückseite, Chips, Maskottchen, Abzeichen) – ohne lesbare Karten, Zahlen oder Text. Texte werden im Code darübergelegt.
2. **Jede Frage mit Karten muss das Validierungsskript bestehen** (`scripts/validate-questions.ts`, ab Phase 2): richtige Antwort = Ergebnis des Evaluators, keine doppelten Karten. Build schlägt sonst fehl.
3. **Inhalte auf Deutsch** (Fragen, Erklärungen, UI). Code-Bezeichner dürfen englisch sein.
4. **Keine erfundenen Wahrscheinlichkeiten oder Push/Fold-Tabellen.** Zahlen nachrechnen (exakte Aufzählung oder Monte-Carlo ≥ 200.000 Durchläufe, per Unit-Test abgesichert) oder als Faustregel formulieren („in der Regel", „meist"). Ranges nur als grobe Kategorien.
5. Regelfragen richten sich nach **TDA-Regeln**; wo Heimrunden oft abweichen, sagt die Erklärung das („Am Heimtisch oft anders – vorher absprechen").
6. Hand-Bewertung ist eine **eigene, getestete Implementierung** (`src/engine/evaluator.ts`) – keine ungeprüfte Fremdbibliothek. Änderungen daran nur mit grünen Tests inkl. Häufigkeitstest.

## Fachliche Kernregeln (Prüfungslogik)
- Fehlerpunkte je Frage 2–5: 5 = Handwertigkeit/Showdown/zwingende Setzregeln · 4 = Wahrscheinlichkeiten, Pot Odds, Turnier-Kernwissen · 3 = Strategie, Position · 2 = Begriffe, Etikette.
- **Bestanden = Fehlerpunkte ≤ 10 UND weniger als zwei falsche Showdown-Fehler-Fragen (`showdownError`).**
- Eine Frage zählt nur als richtig, wenn genau die richtigen Kästchen angekreuzt sind.
- Prüfungssimulation: 30 Fragen (20 Grundstoff, 10 Klasse T), Kapitel 2 und 4 mit je mindestens 4 Fragen.
- Lernmodus: Erklärung erscheint nie vor der eigenen Antwort.

## Fragen schreiben (Konzept 3.3, 5.13)
- JSON je Kapitel unter `src/data/questions/`, ID `KK-NNN` (Kapitelnummer als Präfix).
- Kartennotation: Rang `2–9 T J Q K A` + Farbe `s h d c` (z. B. `Ah Kd`).
- Falsche Antworten plausibel (typische Anfängerfehler), höchstens eine humorvolle Option pro 20 Fragen.
- Erklärung: **warum** richtig, ggf. warum der häufigste Fehler falsch ist; max. 4 Sätze, optional Praxistipp.

## Technik
- Vite + React + TypeScript, Vitest. Kein Backend; Fortschritt in `localStorage` (mit try/catch), Export/Import als JSON.
- `npm run dev` – Testseite · `npm test` – alle Tests · `npm run build` – Typprüfung + Build.
- Engine: `src/engine/cards.ts` (Kartenmodell, Parser, Deck, seedbares Mischen), `src/engine/evaluator.ts`
  (`evaluateBest`, `compareHands`, `determineWinners`, `allBestFives`, `describeHand`).
- Karten-Komponente: `src/components/PlayingCard.tsx` (SVG, optional vierfarbig, `aria-label` wie „Herz-Ass", Einflug-Animation abschaltbar und bei `prefers-reduced-motion` aus).
- Barrierefreiheit: Tastaturbedienung (1–4, Enter), ausreichende Kontraste, Animationen abschaltbar.
