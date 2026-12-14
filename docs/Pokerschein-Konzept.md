# „Der Pokerschein" – Theorieprüfung Texas Hold'em
### Konzept und Umsetzungsplan für Claude Code (Browser-Spiel, Grafiken mit Higgsfield)

---

## 0. Kurzfassung

Ein im Browser spielbarer Übungsfragebogen im Stil der früheren Führerschein-Theorieprüfung: Fragebögen, Fehlerpunkte, „mehrere Antworten können richtig sein", Bildfragen, Lernstand je Frage und eine Prüfungssimulation, die man besteht oder nicht besteht. Thema ist No-Limit Texas Hold'em mit dem Ziel, für einen privaten Pokerabend im Turnierformat (mehrere Tische, später ein Final Table) gut vorbereitet zu sein.

Der Inhalt deckt ab, was eine Pokerschule vermitteln würde: Regeln und Ablauf, Handwertigkeiten, Kartentheorie und Wahrscheinlichkeiten, Setzregeln, Position, Preflop- und Postflop-Strategie, Turnierstrategie bis zum Final Table, Psychologie, Etikette und Fachbegriffe.

Die wichtigste Designentscheidung: **Spielkarten, Boards und Tischsituationen werden im Code gerendert (SVG), nicht mit Higgsfield erzeugt.** Bildgeneratoren erzeugen fehlerhafte Kartenbilder (falsche Symbolanzahl, unlesbare Indizes), und in einem Lernspiel darf eine Karte nie falsch sein. Higgsfield liefert nur Atmosphäre: Titelbild, Tischfilz, Kartenrückseite, Chips, Maskottchen, Abzeichen.

---

## 1. Spielprinzip und Modi

### 1.1 Das Führerschein-Gefühl (bewusst übernommen)
| Führerschein-Element | Umsetzung im Pokerschein |
|---|---|
| Grundstoff / Zusatzstoff | **Grundstoff** = Regeln, Handwertigkeit, Begriffe, Etikette · **Zusatzstoff „Klasse T"** (T = Turnier) = Turnierstrategie, ICM, Final Table |
| Fehlerpunkte 2–5 je Frage | Jede Frage hat 2, 3, 4 oder 5 Fehlerpunkte, abhängig davon, wie teuer der Fehler am echten Tisch wäre |
| „Vorfahrtsfehler" (2× 5 Punkte = durchgefallen) | **„Showdown-Fehler"**: zwei falsch beantwortete 5-Punkte-Fragen (Handwertigkeit/Showdown-Regeln) führen unabhängig von der Gesamtpunktzahl zum Nichtbestehen |
| Mehrfachauswahl | Bei vielen Fragen sind mehrere Antworten richtig; nur vollständig richtig angekreuzt zählt als richtig |
| Zahlenfragen | Eingabe einer Zahl (z. B. Outs, benötigte Equity in %) |
| Bildfragen | Board und Handkarten als SVG, Tischgrafik mit Positionen, Stacks und Aktionen |
| Fragebogen-Optik | Grauer Prüfungsbogen mit Kreuzkästchen, Fragennummer, Punktwert oben rechts, „Abgeben"-Button |
| Lernstand je Frage | Ampel: grau (neu) → rot (falsch) → gelb (1× richtig) → grün (2× in Folge richtig) |

### 1.2 Modi
1. **Lernmodus nach Themen** – Kapitel wählen, Fragen in beliebiger Reihenfolge, Erklärung sofort nach dem Antworten. Erst antworten, dann auflösen: Die Erklärung erscheint nie vor der eigenen Antwort.
2. **Prüfungssimulation** – 30 Fragen (20 Grundstoff, 10 Klasse T), keine Zwischenauflösung, Fragen überspringen und markieren möglich, Abgabe am Ende. **Bestanden bei höchstens 10 Fehlerpunkten und weniger als zwei Showdown-Fehlern.** Danach eine Auswertung mit allen Fehlern und Erklärungen.
3. **Fehlertraining** – nur rote und gelbe Fragen (Leitner-System mit 3 Fächern).
4. **Trainingsplatz (unendlich generierte Aufgaben)** – Zufallsaufgaben aus Generatoren (siehe Abschnitt 4): „Wer gewinnt?", „Beste fünf Karten wählen", „Outs zählen", „Pot Odds", „Position benennen". Hier wird nur geübt, nichts gezählt.
5. **Final-Table-Prüfung (Bonus, freischaltbar nach bestandener Simulation)** – 10 zusammenhängende Szenariofragen eines simulierten Turnierverlaufs: frühe Phase → Bubble → Tischauflösung → Final Table → Heads-up.
6. **Turnier-Briefing für den Pokerabend** – Ihr tragt eure Hausregeln ein (Startstack, Blindstruktur, Rebuy ja/nein, Anzahl Tische, Auszahlung). Das Spiel erzeugt daraus ein Spickzettel-Blatt (z. B. „Euer Startstack sind 100 BB im ersten Level, bei Level 6 sind es noch 25 BB") und passende Fragen zu genau eurer Struktur.

### 1.3 Belohnung
- Fortschritt je Kapitel als Prozent und Ampelleiste.
- Nach bestandener Prüfung eine **Pokerschein-Urkunde** (per Canvas erzeugt, mit Name, Datum, Fehlerpunkten), druckbar und als PNG speicherbar – gut für den Gruppenchat vor dem Pokerabend.
- Abzeichen (Higgsfield): „Nuts erkannt", „Kein Showdown-Fehler", „Bubble überlebt", „Final Table", „Heads-up-Champion".

---

## 2. Inhaltsplan (Kapitel des Fragenkatalogs)

Zielumfang: **ca. 250–300 handgeschriebene Fragen** plus unbegrenzt generierte Aufgaben. Die Kapitelnummern dienen als ID-Präfix.

| Nr. | Kapitel | Stoff | Inhalte |
|---|---|---|---|
| 1 | Regeln & Ablauf | Grund | Blinds, Button, Reihenfolge der Setzrunden (Preflop, Flop, Turn, River), Showdown, Split-Pot, Side-Pot, Heads-up-Sonderregel, „Board plays", ungerader Chip |
| 2 | Handwertigkeiten | Grund (viele 5-Punkte-Fragen) | Rangfolge der zehn Hände, Kicker, Gleichstand, Wheel (A-2-3-4-5), kein „Wrap-around", Farben haben keinen Rang, beste fünf aus sieben |
| 3 | Kartentheorie & Wahrscheinlichkeiten | Grund | 52 Karten, 1.326 Starthand-Kombinationen, 169 strategisch verschiedene Starthände, Kombinatorik (Paare 6, suited 4, offsuit 12), Outs, Zweier-/Vierer-Regel, typische Preflop-Duelle |
| 4 | Setzregeln (Bietverhalten formal) | Grund (5-Punkte-Fragen möglich) | Mindest-Raise, All-in unter vollem Raise, Ein-Chip-Regel, String Bet, verbale Ansagen sind bindend, Handeln außerhalb der Reihe |
| 5 | Position & Preflop | Grund | Positionsnamen (UTG … BB), Positionsvorteil, Opening Ranges grob, Limpen vs. Raisen, 3-Bet, Hände spielen nach Position |
| 6 | Pot Odds & Erwartungswert | Grund | Benötigte Equity, Pot Odds vs. Equity, implizite Odds, EV-Grundidee |
| 7 | Postflop-Strategie | Grund | Board-Textur (trocken/nass), C-Bet, Value Bet vs. Bluff, Semi-Bluff, Check-Raise, Pot Control, Bet Sizing |
| 8 | Turnierstrategie | Klasse T | Stack in Big Blinds, M-Ratio, Phasen (früh/mittel/spät), Push/Fold, Big-Blind-Ante, Bubble, ICM, Tischausgleich und -auflösung, Color-up/Chip Race |
| 9 | Final Table & Heads-up | Klasse T | Pay Jumps, Shortstack-/Bigstack-Rolle, Heads-up-Strategie, Deal-Gespräche (nur als Hausregel) |
| 10 | Psychologie & Tells | Grund | Tilt, Image, Table Talk, typische Tells (mit Vorsicht), Anpassen an Freizeitspieler |
| 11 | Etikette & Tischregeln | Grund | Slow Roll, Angle Shooting, Karten schützen, „Splashing the pot", Karten zeigen, eine Person pro Hand |
| 12 | Fachbegriffe | Grund | Nuts, Muck, Check, Limp, Straddle, Cooler, Bad Beat, Set vs. Trips, Overpair, Draw, Gutshot, Rake, Tilt usw. |

**Hinweis für die Inhaltserstellung:** Regelfragen (Kapitel 1, 4, 8, 11) richten sich nach den Regeln der Poker Tournament Directors Association (TDA), die im Turnierpoker als Standard gelten. Wo private Runden üblicherweise abweichen, sagt die Erklärung das ausdrücklich („Am Heimtisch oft anders – vorher absprechen").

---

## 3. Fragetypen und Datenmodell

### 3.1 Fragetypen
| Typ | Beschreibung | UI |
|---|---|---|
| `single` | Genau eine Antwort richtig | Kreuzkästchen, nur eins wählbar |
| `multi` | Eine oder mehrere richtig („Mehrere Antworten können richtig sein") | Kreuzkästchen |
| `number` | Zahl eingeben, optional mit Toleranz | Ziffernfeld wie beim Führerschein |
| `pick-cards` | Aus sieben angezeigten Karten die beste Fünferhand anklicken | SVG-Karten, klickbar |
| `order` | Hände nach Wert sortieren (Drag & Drop) | Kartengruppen verschieben |
| `table` | Situationsfrage mit Tischgrafik (Sitze, Button, Stacks, Aktionen, Pot) | SVG-Tisch, darunter Antworten wie `single`/`multi` |

Alle Typen können eine **Kartenanzeige** tragen: `hero` (eigene Hand), `villain` (Gegnerhände), `board` (0–5 Karten).

### 3.2 Kartennotation
Zwei Zeichen pro Karte: Rang `2–9, T, J, Q, K, A` + Farbe `s` (Pik), `h` (Herz), `d` (Karo), `c` (Kreuz). Beispiel: `Ah Kd` = Herz-Ass, Karo-König. Anzeige deutsch: Ass, König, Dame, Bube, Zehn. Vierfarbiges Deck als Option (Karo blau, Kreuz grün) – das hilft bei Flush-Fragen.

### 3.3 JSON-Schema einer Frage
```json
{
  "id": "02-014",
  "chapter": 2,
  "stoff": "grund",
  "points": 5,
  "showdownError": true,
  "type": "single",
  "difficulty": 2,
  "question": "Welche Hand gewinnt?",
  "cards": { "board": ["Ah","7c","4d","2s","9h"], "villain": [["Ad","Kc"],["As","Qh"]] },
  "answers": [
    { "text": "Spieler 1 (A-K)", "correct": true },
    { "text": "Spieler 2 (A-Q)", "correct": false },
    { "text": "Split-Pot", "correct": false }
  ],
  "explanation": "Beide haben ein Ass-Paar. Die beste Fünferhand von Spieler 1 ist A-A-K-9-7, die von Spieler 2 A-A-Q-9-7. Der König als Kicker entscheidet.",
  "tip": "Bei gleichem Paar immer die nächsthöhere Karte vergleichen – bis zu fünf Karten insgesamt.",
  "houseRuleNote": null,
  "tags": ["kicker","showdown"]
}
```
Felder für `number`: `"answer": 33, "tolerance": 1, "unit": "%"`.
Felder für `table`: `"table": { "seats": 9, "button": 6, "hero": 7, "stacks": {...}, "actions": [...], "pot": 450 }`.

### 3.4 Validierung (wichtig)
- **Jede Frage mit Karten wird beim Build automatisch mit der Hand-Bewertungsfunktion geprüft.** Wenn die markierte richtige Antwort nicht zum berechneten Ergebnis passt, schlägt der Build fehl. So rutscht keine falsche Showdown-Frage durch.
- Prüfung auf doppelte Karten innerhalb einer Frage.
- Prozentangaben in Erklärungen zu Wahrscheinlichkeiten werden in einem Unit-Test gegen eine exakte Aufzählung bzw. Monte-Carlo-Simulation (≥ 200.000 Durchläufe) geprüft.

---

## 4. Aufgaben-Generatoren (Trainingsplatz)

Grundlage ist eine eigene, getestete Hand-Bewertungsfunktion (7 Karten → beste 5, Rangvergleich), siehe Abschnitt 7.

| Generator | Ablauf | Schwierigkeitsstufen |
|---|---|---|
| **Wer gewinnt?** | Zufallsboard (5 Karten) + 2–4 Hände; Auswahl Gewinner oder Split | 1: klar verschiedene Handklassen · 2: gleiche Klasse, Kicker entscheidet · 3: Board spielt, Split-Fallen, Wheel, Flush gegen Flush |
| **Beste fünf Karten** | 7 Karten anzeigen, die 5 der besten Hand anklicken (bei mehreren gleichwertigen Lösungen jede akzeptieren) | nach Handklasse |
| **Handklasse benennen** | Hand + Board → Auswahl aus den 10 Handklassen | – |
| **Outs zählen (Turn → River)** | Hero-Hand, Gegnerhand offen, 4 Board-Karten; Frage: Wie viele Karten gewinnen für Hero? Exakt per Durchrechnen aller 44 restlichen Karten (Split separat ausweisen) | 1: reine Flush-/Straßen-Draws · 2: mit „vergifteten" Outs |
| **Pot Odds** | Pot und Einsatz in Chips → benötigte Equity in % (Formel: Call ÷ (Pot nach dem Call)) | runde → krumme Zahlen |
| **Position benennen** | Tisch mit 6–10 Sitzen, Button markiert, ein Sitz hervorgehoben → Positionsname | – |
| **Stack in BB** | Stack und Blindlevel → Big Blinds und M-Ratio | – |

Erklärungen der Generatoren werden aus Bausteinen zusammengesetzt (z. B. „Beste Hand Spieler 1: Straße 5-6-7-8-9. Beste Hand Spieler 2: Drilling Siebenen. Straße schlägt Drilling.").

---

## 5. Startbestand an Fragen (geprüft, zum Übernehmen)

Format: `[x]` = richtig, `[ ]` = falsch. **FP** = Fehlerpunkte. **SD** = Showdown-Fehler-Frage. Claude Code soll diese Fragen ins JSON-Format übertragen und den Katalog nach demselben Muster auf ca. 250–300 Fragen erweitern (Abschnitt 5.13 enthält die Regeln dafür).

### 5.1 Kapitel 1 – Regeln & Ablauf

**01-001 · 3 FP · single**
Wer setzt vor dem Flop als Erster?
- [ ] Der Spieler auf dem Button
- [ ] Der Small Blind
- [x] Der Spieler links vom Big Blind („Under the Gun")
- [ ] Der Big Blind

*Erklärung:* Vor dem Flop haben die Blinds schon gesetzt, daher beginnt der Spieler links vom Big Blind. Ab dem Flop beginnt der erste noch aktive Spieler links vom Button.

**01-002 · 3 FP · single**
Wer handelt ab dem Flop zuletzt?
- [x] Der Button bzw. der aktive Spieler, der dem Button am nächsten ist (rechts davon)
- [ ] Der Big Blind
- [ ] Der Spieler, der vor dem Flop zuletzt erhöht hat
- [ ] Immer der Small Blind

**01-003 · 4 FP · single**
Heads-up (nur noch zwei Spieler): Wer zahlt den Small Blind?
- [x] Der Spieler auf dem Button
- [ ] Der Spieler, der nicht am Button sitzt
- [ ] Beide zahlen den Big Blind

*Erklärung:* Im Heads-up ist der Button zugleich Small Blind. Er handelt vor dem Flop zuerst, ab dem Flop zuletzt.

**01-004 · 3 FP · multi**
Welche Aussagen zu den Setzrunden sind richtig?
- [x] Es gibt bis zu vier Setzrunden: Preflop, Flop, Turn, River
- [x] Der Flop besteht aus drei Gemeinschaftskarten
- [ ] Turn und River bestehen jeweils aus zwei Karten
- [x] Jeder Spieler bekommt genau zwei verdeckte Karten

**01-005 · 4 FP · single · SD**
Board: `Ks Kh Kd Qc Qs` · Spieler 1: `Ah 2c` · Spieler 2: `7d 7h`. Wer gewinnt?
- [ ] Spieler 1
- [ ] Spieler 2
- [x] Split-Pot

*Erklärung:* Das Board selbst ist ein Full House (Könige voller Damen). Keine Hand verbessert das – die Siebenen ergeben nur K-K-K-7-7, das ist schlechter als K-K-K-Q-Q. Beide spielen das Board.

**01-006 · 3 FP · single**
Ein Pot kann nicht gleichmäßig geteilt werden. Wer erhält bei zwei Gewinnern den übrig bleibenden Chip (nach TDA-Regel)?
- [x] Der erste Gewinner links vom Button
- [ ] Der Gewinner mit dem größeren Stack
- [ ] Der Dealer behält ihn
- [ ] Er bleibt im Pot für die nächste Hand

**01-007 · 4 FP · single**
A ist mit 500 All-in, B und C haben je 2.000 und gehen mit. Wie viel liegt im Hauptpot (ohne Blinds)?
- [ ] 500
- [ ] 1.000
- [x] 1.500
- [ ] 4.500

*Erklärung:* A kann von jedem Gegner nur so viel gewinnen, wie er selbst eingesetzt hat: 3 × 500 = 1.500. Alles, was B und C darüber hinaus setzen, geht in einen Side-Pot, den nur B oder C gewinnen kann.

**01-008 · 3 FP · single**
Am River wird gesetzt und gecallt. Wer muss seine Karten nach TDA-Regel zuerst zeigen?
- [x] Der Spieler, der in der letzten Setzrunde zuletzt aggressiv war (gesetzt/erhöht hat)
- [ ] Immer der Spieler links vom Button
- [ ] Der Spieler, der gecallt hat
- [ ] Wer zuerst möchte

*Erklärung:* Ohne Einsatz in der letzten Runde zeigt der erste Spieler links vom Button zuerst. Am Heimtisch wird das oft lockerer gehandhabt – vorher klären.

### 5.2 Kapitel 2 – Handwertigkeiten

**02-001 · 5 FP · order · SD**
Sortiere von stark nach schwach: Flush · Straße · Full House · Drilling · Zwei Paare
- Lösung: Full House > Flush > Straße > Drilling > Zwei Paare

**02-002 · 5 FP · single · SD**
Welche Hand ist stärker?
- [x] Flush
- [ ] Straße
- [ ] Beide gleich stark

**02-003 · 4 FP · multi**
Welche Fünferkombinationen sind Straßen?
- [x] A-2-3-4-5
- [x] T-J-Q-K-A
- [ ] Q-K-A-2-3
- [x] 5-6-7-8-9

*Erklärung:* Das Ass zählt hoch oder niedrig, aber eine Straße „um die Ecke" gibt es nicht. A-2-3-4-5 („Wheel") ist die niedrigste Straße.

**02-004 · 5 FP · single · SD**
Board: `Ah 7c 4d 2s 9h` · Spieler 1: `Ad Kc` · Spieler 2: `As Qh`. Wer gewinnt?
- [x] Spieler 1
- [ ] Spieler 2
- [ ] Split-Pot

*Erklärung:* A-A-K-9-7 schlägt A-A-Q-9-7 – der Kicker entscheidet.

**02-005 · 5 FP · single · SD**
Board: `Ah Kh Qc Jd 3s` · Spieler 1: `Tc 2c` · Spieler 2: `Th 9h`. Wer gewinnt?
- [ ] Spieler 1
- [ ] Spieler 2
- [x] Split-Pot

*Erklärung:* Beide haben die Straße A-K-Q-J-T. Farben haben im Hold'em keinen Rang, die Herz-Karten von Spieler 2 ergeben keinen Flush (nur vier Herz insgesamt).

**02-006 · 4 FP · single · SD**
Board: `9h 9c 5d 5s Kh` · Spieler 1: `Ac 2d` · Spieler 2: `Qh Qd`. Wer gewinnt?
- [ ] Spieler 1
- [x] Spieler 2
- [ ] Split-Pot

*Erklärung:* Spieler 2 hat Damen und Neunen (Q-Q-9-9-K). Spieler 1 hat nur Neunen und Fünfen mit Ass-Kicker (9-9-5-5-A). Das höhere obere Paar entscheidet. Achtung: Mit drei Paaren zählen nur die zwei höchsten.

**02-007 · 5 FP · single · SD**
Board: `Ks 9s 6s 3s 2h` · Spieler 1: `As 4d` · Spieler 2: `Qs Js`. Wer gewinnt?
- [x] Spieler 1
- [ ] Spieler 2
- [ ] Split-Pot

*Erklärung:* Beide haben einen Pik-Flush. Verglichen wird die höchste Karte: A-K-9-6-3 schlägt K-Q-J-9-6.

**02-008 · 4 FP · single**
Was ist ein „Kicker"?
- [ ] Die höchste Karte auf dem Board
- [x] Eine Beikarte, die bei gleicher Handklasse den Gewinner bestimmt
- [ ] Ein Spieler, der nach dem Flop aggressiv setzt
- [ ] Die Karte, die der Dealer vor dem Flop verbrennt

**02-009 · 3 FP · single**
Wie viele Karten bilden die gewertete Hand im Showdown?
- [ ] Alle sieben
- [ ] Sechs
- [x] Fünf – die beste Kombination aus zwei eigenen und fünf Gemeinschaftskarten, beliebig gemischt
- [ ] Genau zwei eigene und drei vom Board

*Erklärung:* Im Hold'em darf man null, eine oder beide eigenen Karten verwenden. Die Regel „genau zwei eigene" gilt für Omaha.

**02-010 · 5 FP · single · SD**
Board: `8c 8d 8h 4s 4c` · Spieler 1: `8s 2d` · Spieler 2: `Ah Ad`. Wer gewinnt?
- [x] Spieler 1
- [ ] Spieler 2
- [ ] Split-Pot

*Erklärung:* Spieler 1 hat einen Vierling (8-8-8-8). Spieler 2 hat ein Full House (8-8-8-A-A). Vierling schlägt Full House.

### 5.3 Kapitel 3 – Kartentheorie & Wahrscheinlichkeiten

**03-001 · 3 FP · number**
Wie viele verschiedene Starthand-Kombinationen (zwei Karten) gibt es?
- Antwort: **1326**

*Erklärung:* 52 × 51 ÷ 2 = 1.326. Strategisch unterscheidet man nur 169 Starthände (13 Paare, 78 suited, 78 offsuit).

**03-002 · 3 FP · multi**
Wie viele Kombinationen gibt es für …?
- [x] ein bestimmtes Pocket Pair (z. B. A-A): 6
- [x] eine bestimmte suited Hand (z. B. A-K suited): 4
- [ ] eine bestimmte offsuit Hand (z. B. A-K offsuit): 16
- [x] A-K insgesamt (suited + offsuit): 16

*Erklärung:* A-K offsuit hat 12 Kombinationen, suited 4, zusammen 16.

**03-003 · 3 FP · single**
Wie oft bekommt man ungefähr Pocket Aces?
- [ ] Etwa jede 50. Hand
- [ ] Etwa jede 100. Hand
- [x] Etwa jede 221. Hand
- [ ] Etwa jede 1.000. Hand

**03-004 · 3 FP · single**
Du hältst ein Pocket Pair. Wie wahrscheinlich triffst du auf dem Flop mindestens einen Drilling (Set)?
- [ ] Etwa 4 %
- [x] Etwa 12 % (ca. 1 zu 7,5)
- [ ] Etwa 25 %
- [ ] Etwa 33 %

*Erklärung:* Der genaue Wert liegt bei rund 11,8 %. Daraus folgt die Faustregel „Set Mining lohnt sich nur, wenn tief genug Chips dahinter stehen".

**03-005 · 4 FP · number**
Du hast nach dem Flop einen Flush-Draw (vier Karten einer Farbe). Wie viele Outs hast du, um den Flush zu vervollständigen?
- Antwort: **9**

*Erklärung:* 13 Karten pro Farbe, vier sind sichtbar → 9 Outs.

**03-006 · 4 FP · single**
Faustregel „Zweier-/Vierer-Regel": Wie schätzt du am Flop die Wahrscheinlichkeit, bis zum River zu treffen, wenn du alle Karten bis zum River siehst?
- [ ] Outs × 2
- [x] Outs × 4
- [ ] Outs × 10
- [ ] Outs ÷ 2

*Erklärung:* Flop → River: Outs × 4. Nur eine Karte (Flop → Turn oder Turn → River): Outs × 2. Für 9 Outs ergibt das etwa 36 % bzw. 18 % (genau: 35 % bzw. 19,6 %).

**03-007 · 4 FP · multi**
Welche Draws haben am Flop 8 Outs?
- [x] Open-Ended Straight Draw (z. B. 7-8 auf 6-9-K)
- [ ] Gutshot (z. B. 7-8 auf 5-9-K)
- [ ] Flush-Draw
- [x] Double Gutshot (z. B. 9-7 auf J-8-5)

*Erklärung:* Gutshot = 4 Outs, Flush-Draw = 9. Der Double Gutshot hat zwei Lücken mit je vier Karten (hier jede 6 und jede T).

**03-008 · 3 FP · single**
Preflop All-in: A-A gegen K-K. Wie oft gewinnen die Asse ungefähr?
- [ ] 50 %
- [ ] 65 %
- [x] 82 %
- [ ] 95 %

**03-009 · 3 FP · single**
Preflop All-in: Q-Q gegen A-K offsuit. Was trifft zu?
- [ ] A-K ist leichter Favorit
- [x] Q-Q ist leichter Favorit (ca. 57 : 43) – ein „Coinflip"
- [ ] Q-Q ist klarer Favorit (ca. 80 : 20)

*Erklärung:* Ein Paar gegen zwei höhere Karten ist ungefähr 55 : 45 bis 57 : 43 – deshalb heißt die Situation „Coinflip".

**03-010 · 3 FP · single**
Preflop: A-K gegen A-Q. Was trifft zu?
- [ ] Ungefähr ausgeglichen
- [x] A-K ist etwa 3 : 1 Favorit, weil A-Q „dominiert" ist
- [ ] A-Q ist Favorit, weil es mehr Straßenmöglichkeiten hat

### 5.4 Kapitel 4 – Setzregeln

**04-001 · 5 FP · number · SD**
Blinds 50/100. Spieler A erhöht auf 300. Auf welchen Betrag muss Spieler B mindestens erhöhen (Re-Raise)?
- Antwort: **500**

*Erklärung:* Eine Erhöhung muss mindestens so groß sein wie die vorherige Erhöhung in dieser Runde. A hat um 200 erhöht (von 100 auf 300), also muss B auf mindestens 300 + 200 = 500 gehen.

**04-002 · 4 FP · single**
Blinds 100/200. Du legst wortlos einen einzelnen 1.000er-Chip vor dich, ohne etwas zu sagen. Wie wird das nach TDA-Regel gewertet?
- [ ] Als Erhöhung auf 1.000
- [x] Als Call (Mitgehen)
- [ ] Als ungültige Aktion, die wiederholt werden muss

*Erklärung:* Ein einzelner übergroßer Chip ohne Ansage gilt als Call. Wer erhöhen will, sagt „Raise" bzw. den Betrag an, bevor der Chip die Linie überquert.

**04-003 · 4 FP · single**
Was ist ein „String Bet"?
- [ ] Ein Einsatz in mehreren Farben
- [x] Chips werden ohne vorherige Ansage in mehreren Bewegungen nachgeschoben – das ist nicht erlaubt
- [ ] Eine Serie von Value Bets über drei Straßen
- [ ] Ein erlaubter Trick, um Gegner zu verunsichern

**04-004 · 4 FP · multi**
Welche Aussagen sind richtig?
- [x] Eine klare verbale Ansage („Raise auf 600") ist bindend
- [x] Wer außerhalb der Reihe handelt, kann an seine Ansage gebunden werden, wenn sich die Situation bis zu ihm nicht ändert
- [ ] Wer „Check" sagt, darf es sich anders überlegen, solange noch keine Chips bewegt wurden
- [x] Man sollte am Tisch nie über eine laufende Hand sprechen, an der man nicht beteiligt ist

**04-005 · 5 FP · single · SD**
Blinds 100/200. A erhöht auf 600. B (Small Blind) geht mit seinen letzten 800 All-in. C (Big Blind) callt. Darf A jetzt noch einmal erhöhen?
- [ ] Ja, eine Erhöhung ist immer möglich
- [x] Nein – Bs All-in war um nur 200 höher, das ist weniger als eine volle Erhöhung (400), daher wird die Setzrunde für A nicht wieder eröffnet. A kann nur callen oder folden.
- [ ] Nur wenn C einverstanden ist

*Erklärung:* Ein All-in unter einer vollen Mindesterhöhung eröffnet das Setzen für Spieler, die bereits gehandelt haben, nicht neu (TDA). Am Heimtisch ist diese Regel oft unbekannt – gut, sie zu kennen.

### 5.5 Kapitel 5 – Position & Preflop

**05-001 · 3 FP · table**
Tisch mit 9 Spielern. Wie heißt der Sitz direkt rechts vom Button?
- [ ] Under the Gun
- [ ] Hijack
- [x] Cutoff
- [ ] Lojack

*Positionen (9 Spieler, im Uhrzeigersinn ab dem Small Blind):* SB · BB · UTG · UTG+1 · UTG+2 (MP) · Lojack · Hijack · Cutoff · Button.

**05-002 · 3 FP · single**
Warum ist der Button die beste Position?
- [ ] Er zahlt keine Blinds
- [x] Er handelt ab dem Flop in jeder Setzrunde zuletzt und hat dadurch die meisten Informationen
- [ ] Er bekommt statistisch bessere Karten
- [ ] Er darf zuerst ansagen

**05-003 · 3 FP · multi**
Welche Faustregeln gelten preflop für Turniere?
- [x] In früher Position nur mit starken Händen eröffnen
- [x] Spät (Cutoff, Button) können deutlich mehr Hände eröffnet werden
- [ ] Limpen (nur den Big Blind mitgehen) ist die beste Standarderöffnung
- [x] Wer als Erster ins Spiel kommt, sollte eher erhöhen als limpen

**05-004 · 3 FP · single**
Was ist eine „3-Bet"?
- [ ] Drei Spieler setzen in derselben Runde
- [x] Die erste Re-Raise auf eine Eröffnungserhöhung (vor dem Flop zählt der Big Blind als erster „Bet")
- [ ] Ein Einsatz von dreimal dem Pot
- [ ] Ein Bluff über drei Straßen

### 5.6 Kapitel 6 – Pot Odds & EV

**06-001 · 4 FP · number**
Im Pot liegen 100. Dein Gegner setzt 100 (Pot-Bet). Wie viel Gewinnwahrscheinlichkeit (Equity) brauchst du mindestens, damit sich ein Call auf lange Sicht lohnt? (in %)
- Antwort: **33** (Toleranz ±1)

*Erklärung:* Du zahlst 100, um einen Pot von 300 zu gewinnen (100 + 100 + dein Call). 100 ÷ 300 = 33 %.

**06-002 · 4 FP · number**
Pot 100, Gegner setzt 50 (halber Pot). Benötigte Equity in %?
- Antwort: **25**

**06-003 · 4 FP · single**
Turn, Pot 200, Gegner setzt 100. Du hast einen Flush-Draw (9 Outs) und siehst nur noch den River. Lohnt sich der Call allein nach Pot Odds?
- [ ] Ja, klar
- [x] Knapp nein: Du brauchst 25 % Equity, hast aber nur rund 19,6 % (9 ÷ 46)
- [ ] Das lässt sich nicht berechnen

*Erklärung:* Der Call kann trotzdem richtig sein, wenn du bei getroffenem Flush noch viel gewinnst („implizite Odds"). Gegen einen kurzen Stack fallen diese weg.

**06-004 · 3 FP · single**
Was bedeutet „implizite Odds"?
- [x] Chips, die du zusätzlich gewinnen kannst, wenn du triffst – sie verbessern den Wert eines Calls über die direkten Pot Odds hinaus
- [ ] Die Gewinnchance vor dem Flop
- [ ] Der Anteil des Pots, der als Rake abgezogen wird

### 5.7 Kapitel 7 – Postflop

**07-001 · 3 FP · single**
Was ist eine „Continuation Bet" (C-Bet)?
- [x] Der Preflop-Raiser setzt am Flop erneut
- [ ] Ein Call, um im Spiel zu bleiben
- [ ] Ein Einsatz am River nach drei Checks
- [ ] Ein Einsatz außerhalb der Reihe

**07-002 · 3 FP · multi**
Welche Flops gelten als „nass" (viele mögliche Draws)?
- [x] `9h 8h 6c`
- [ ] `Kd 7c 2s`
- [x] `Js Ts 8d`
- [ ] `Ac As 4d`

*Erklärung:* Verbundene und farbgleiche Boards geben vielen Händen Straßen- und Flush-Draws. K-7-2 in drei Farben ist das klassische trockene Board.

**07-003 · 3 FP · single**
Was ist ein Semi-Bluff?
- [ ] Ein halb so großer Bluff
- [x] Ein Einsatz mit einer aktuell schwachen Hand, die sich noch stark verbessern kann (z. B. Flush-Draw)
- [ ] Ein Bluff, den man aufdeckt
- [ ] Ein Call mit der zweitbesten Hand

**07-004 · 3 FP · single**
Warum setzt man mit einer starken Hand (Value Bet)?
- [x] Um von schlechteren Händen bezahlt zu werden
- [ ] Damit alle Gegner folden
- [ ] Um den Pot klein zu halten

**07-005 · 3 FP · multi**
Gegen viele Freizeitspieler, die zu oft callen („Calling Stations"), gilt:
- [x] Mehr und größer für Value setzen
- [ ] Mehr bluffen
- [x] Weniger bluffen
- [ ] Mit starken Händen slowplayen

### 5.8 Kapitel 8 – Turnierstrategie (Klasse T)

**08-001 · 3 FP · number**
Dein Stack: 4.500. Blinds 150/300. Wie viele Big Blinds hast du?
- Antwort: **15**

**08-002 · 4 FP · single**
Was beschreibt die „M-Ratio" (Harrington)?
- [x] Stack geteilt durch die Summe aus Small Blind, Big Blind und allen Antes einer Runde – also wie viele Umläufe du ohne Spielen überlebst
- [ ] Stack geteilt durch den Durchschnittsstack
- [ ] Anzahl der noch verbliebenen Spieler

**08-003 · 4 FP · single**
Faustregel: Ab welcher Stackgröße spielt man im Turnier meist nur noch „Push or Fold" (All-in oder aufgeben)?
- [ ] Unter 50 BB
- [ ] Unter 30 BB
- [x] Unter etwa 10–15 BB
- [ ] Erst unter 2 BB

*Erklärung:* Mit so wenig Chips lässt ein normaler Raise kaum Raum für Postflop-Spiel. Ein All-in nutzt die Fold Equity – die Chance, dass alle aufgeben.

**08-004 · 4 FP · multi**
Was gilt an der „Bubble" (kurz bevor die Geldränge erreicht sind)?
- [x] Mittlere Stacks sollten vorsichtiger callen, denn ein Ausscheiden kostet sicheres Preisgeld
- [x] Große Stacks können mehr Druck machen, weil die anderen ungern callen
- [ ] Jeder sollte möglichst viele All-ins callen
- [x] Ein All-in zu callen erfordert eine stärkere Hand als ein All-in selbst zu spielen

**08-005 · 4 FP · single**
Was besagt das „Independent Chip Model" (ICM) im Kern?
- [ ] Jeder Chip ist gleich viel Geld wert
- [x] Chips sind nicht linear in Preisgeld umzurechnen: Zusätzliche Chips sind weniger wert als die Chips, die man verlieren kann
- [ ] Der Chipleader gewinnt immer den größten Anteil
- [ ] Chips werden am Ende gleichmäßig verteilt

**08-006 · 3 FP · single**
Was ist eine „Big-Blind-Ante"?
- [x] Der Big Blind zahlt die Ante für den ganzen Tisch (meist in Höhe des Big Blinds)
- [ ] Jeder Spieler zahlt eine Ante in Höhe des Big Blinds
- [ ] Der Big Blind wird verdoppelt

**08-007 · 3 FP · multi**
Euer Turnier läuft an zwei Tischen. Welche Aussagen sind üblich?
- [x] Tische werden ausgeglichen, wenn die Spielerzahl zu ungleich wird
- [x] Sobald alle verbliebenen Spieler an einen Tisch passen, wird der Final Table gebildet und die Plätze werden meist neu ausgelost
- [ ] Wer an einen anderen Tisch wechselt, bekommt einen neuen Startstack
- [x] Chips werden beim Tischwechsel mitgenommen

**08-008 · 2 FP · single**
Was bedeutet „Color-up" bzw. „Chip Race"?
- [x] Kleine Chip-Werte werden aus dem Spiel genommen und in größere umgetauscht; Restchips werden per Kartenverlosung verteilt
- [ ] Spieler tauschen ihre Chips gegen Geld
- [ ] Eine Sonderrunde mit doppelten Blinds

### 5.9 Kapitel 9 – Final Table & Heads-up (Klasse T)

**09-001 · 4 FP · single**
Final Table, 5 Spieler, große Preisgeldsprünge. Du hast einen mittleren Stack, zwei Spieler haben unter 5 BB. Was ist meist richtig?
- [ ] Jedes All-in der Shortstacks mit mittelmäßigen Händen callen
- [x] Vorsichtig bleiben und die kurzen Stacks möglichst zuerst ausscheiden lassen – jeder Ausfall erhöht dein sicheres Preisgeld
- [ ] Selbst All-in gehen, um die Shortstacks unter Druck zu setzen, egal mit welcher Hand

**09-002 · 3 FP · single**
Was ändert sich im Heads-up gegenüber einem vollen Tisch?
- [x] Man spielt deutlich mehr Hände und aggressiver, weil man in jeder Runde einen Blind zahlt
- [ ] Man spielt nur noch Premiumhände
- [ ] Die Handwertigkeiten ändern sich

### 5.10 Kapitel 10 – Psychologie & Tells

**10-001 · 3 FP · single**
Was bedeutet „Tilt"?
- [x] Durch Frust oder Ärger (z. B. nach einem Bad Beat) schlechtere, emotionale Entscheidungen treffen
- [ ] Die Karten schräg halten
- [ ] Ein absichtlich langsames Aufdecken

**10-002 · 2 FP · multi**
Welche Aussagen zu Tells sind sinnvoll?
- [x] Tells sind bei Freizeitspielern zuverlässiger als bei Profis
- [x] Wichtiger als ein einzelnes Signal ist eine Abweichung vom gewohnten Verhalten eines Spielers
- [ ] Wer zittert, blufft immer
- [x] Das eigene Verhalten sollte möglichst gleichförmig sein, egal welche Karten man hat

### 5.11 Kapitel 11 – Etikette

**11-001 · 3 FP · single**
Was ist ein „Slow Roll"?
- [ ] Langsames Austeilen
- [x] Mit der sicher besten Hand im Showdown absichtlich lange zögern, bevor man aufdeckt – gilt als grob unhöflich
- [ ] Eine Strategie, den Pot klein zu halten

**11-002 · 3 FP · multi**
Was gehört zu gutem Benehmen am Pokertisch?
- [x] Erst handeln, wenn man an der Reihe ist
- [x] Chips vor sich setzen, statt sie in den Pot zu werfen („Splashing")
- [ ] Mitspielern während einer Hand Tipps geben
- [x] Die eigenen Karten schützen (z. B. Chip darauflegen)

### 5.12 Kapitel 12 – Fachbegriffe

**12-001 · 2 FP · single**
Was sind die „Nuts"?
- [x] Die bestmögliche Hand bei einem bestimmten Board
- [ ] Die schlechteste Starthand (7-2 offsuit)
- [ ] Chips mit dem niedrigsten Wert

**12-002 · 2 FP · single**
Unterschied zwischen „Set" und „Trips"?
- [x] Set = Pocket Pair + eine passende Karte auf dem Board; Trips = eine Karte auf der Hand + ein Paar auf dem Board
- [ ] Beide Begriffe bedeuten exakt dasselbe, auch strategisch
- [ ] Set = drei gleiche auf dem Board

*Erklärung:* Beides ist ein Drilling, aber ein Set ist viel besser versteckt und daher meist wertvoller.

**12-003 · 2 FP · single**
Was bedeutet „muck"?
- [x] Karten verdeckt wegwerfen bzw. den Stapel abgeworfener Karten
- [ ] Den Pot einsammeln
- [ ] Den Small Blind zahlen

### 5.13 Regeln für die Erweiterung des Katalogs durch Claude Code
1. Pro Kapitel mindestens 20 Fragen, Kapitel 2 und 4 mindestens 30 (Kernstoff).
2. Etwa 30 % `multi`, 15 % `number`, 25 % mit Kartenanzeige, 10 % `table`.
3. Falsche Antworten sollen plausibel sein – typische Anfängerfehler, keine Scherzantworten (höchstens eine humorvolle Option pro 20 Fragen).
4. Jede Erklärung sagt, **warum** die richtige Antwort richtig ist, und wo sinnvoll, **warum der häufigste Fehler falsch** ist. Maximal 4 Sätze, optional ein Praxistipp für den Heimabend.
5. Keine Behauptungen ohne sichere Grundlage. Strategiefragen beschreiben Faustregeln und sind als solche gekennzeichnet („in der Regel", „meist"). Keine erfundenen Push/Fold-Tabellen; wenn Ranges abgefragt werden, nur als grobe Kategorien.
6. Alle Kartenfragen müssen den automatischen Prüfer aus Abschnitt 3.4 bestehen.
7. Fehlerpunkte: 5 = Handwertigkeit/Showdown/zwingende Setzregeln · 4 = Wahrscheinlichkeiten, Pot Odds, Turnier-Kernwissen · 3 = Strategie, Position · 2 = Begriffe, Etikette.

---

## 6. Gestaltung, Grafik und Higgsfield

### 6.1 Look & Feel
- **Stil:** „Fahrschul-Prüfungsbogen trifft Casino". Der Fragebogen selbst ist bewusst nüchtern (hellgrauer Bogen, schwarze Kreuzkästchen, Punktwert in einem Kasten oben rechts), eingebettet in eine dunkelgrüne Filz-Tischumgebung mit warmem Licht.
- **Schrift:** eine gut lesbare Grotesk für Fragen (z. B. „Inter" oder „Source Sans 3"), eine Schreibmaschinen-/Formularschrift für Formularelemente (z. B. „IBM Plex Mono").
- **Karten:** SVG im Code, klassisches Layout, groß und gut lesbar, optional vierfarbig. Karten fliegen beim Aufdecken kurz ein (CSS-Animation, abschaltbar).
- **Ton:** Ein freundlicher „Fahrlehrer-Croupier" (Maskottchen) kommentiert Ergebnisse in kurzen Sätzen, z. B. „Das war ein Showdown-Fehler – an eurem Pokerabend hätte das den Pot gekostet."
- **Responsiv:** Desktop und Tablet zuerst, auf dem Smartphone spielbar (Karten skalieren, Tisch vereinfacht).

### 6.2 Grafiken mit Higgsfield (sparsam, ca. 12–15 Bilder)
Higgsfield nur für Stimmungsbilder, nichts mit lesbaren Karten, Zahlen oder Text. Vor dem Generieren die Kosten mit der Kostenschätzung prüfen; erst je ein Testbild in niedriger Auflösung, dann die Serie im gleichen Stil.

| # | Asset | Format | Prompt-Vorschlag (Englisch) |
|---|---|---|---|
| 1 | Titelbild / Startscreen | 16:9 | `moody top-down view of a green felt poker table under a single warm pendant lamp, scattered casino chips, an old-fashioned paper exam form with checkboxes and a pencil lying on the felt, cinematic, shallow depth of field, no readable text, no playing card faces` |
| 2 | Tischfilz-Hintergrund (kachelbar) | 1:1 | `seamless tileable texture of dark green poker table felt, subtle fabric fibers, soft vignette, top-down, no objects` |
| 3 | Kartenrückseite | 2:3 | `elegant playing card back design, symmetrical ornamental pattern in deep burgundy and gold, art deco style, flat, centered, no text, no logos` |
| 4–6 | Chips (einzeln, freigestellt) – drei Farben | 1:1 | `single casino poker chip, top-down, [red / blue / black] with white edge spots, clean studio lighting, plain background, no numbers, no text` → danach Hintergrund entfernen |
| 7 | Maskottchen „Fahrlehrer-Croupier" neutral | 3:4 | `friendly middle-aged croupier character in a vest and bow tie holding a clipboard, warm smile, semi-realistic illustrated style, plain dark green background, waist-up` |
| 8 | Maskottchen jubelnd (bestanden) | 3:4 | gleicher Charakter, „giving a thumbs up, delighted expression" (mit Referenzbild aus #7 für Konsistenz) |
| 9 | Maskottchen enttäuscht (nicht bestanden) | 3:4 | gleicher Charakter, „shaking head kindly, sympathetic expression" |
| 10 | Urkunden-Hintergrund | A4 hoch | `vintage certificate paper with ornate guilloche border in green and gold, empty center area, subtle poker chip watermark, no text` |
| 11–15 | Abzeichen (Nuts, Kein Showdown-Fehler, Bubble überlebt, Final Table, Heads-up-Champion) | 1:1 | `round enamel badge icon, poker theme, [motif], gold rim, flat illustration, centered, plain background, no text` |

Optional später: eine 5–8-sekündige Intro-Animation aus Bild 1 (langsamer Kameraschwenk über den Tisch) mit Higgsfield-Video.

Texte auf Urkunde und Abzeichen werden im Code darübergelegt, nie ins Bild generiert.

---

## 7. Technik

### 7.1 Stack
- **Vite + TypeScript + React** (einfach zu bauen, statisch zu hosten, gut für Claude Code).
- Kein Backend. Fortschritt in `localStorage` (mit try/catch), Export/Import des Lernstands als JSON-Datei, damit man zwischen Geräten wechseln kann.
- Statisch deploybar (z. B. GitHub Pages, Netlify oder als einzelner Build-Ordner).
- Tests mit **Vitest**.

### 7.2 Projektstruktur
```
pokerschein/
├─ CLAUDE.md                 ← Kurzfassung dieses Konzepts + Regeln für Claude Code
├─ docs/KONZEPT.md           ← dieses Dokument
├─ public/assets/            ← Higgsfield-Bilder (webp, optimiert)
├─ src/
│  ├─ engine/
│  │  ├─ cards.ts            ← Kartentyp, Parser „Ah", Deck, Mischen (seedbar)
│  │  ├─ evaluator.ts        ← 7-Karten-Bewertung, Rangvergleich, beste 5 Karten
│  │  ├─ equity.ts           ← Outs exakt, Monte-Carlo-Equity
│  │  └─ potOdds.ts
│  ├─ generators/            ← Trainingsplatz-Aufgaben (Abschnitt 4)
│  ├─ data/questions/        ← ein JSON je Kapitel
│  ├─ exam/                  ← Prüfungslogik, Fehlerpunkte, Showdown-Fehler, Leitner
│  ├─ components/            ← Card, Board, PokerTable, QuestionSheet, Checkbox, NumberPad …
│  ├─ screens/               ← Start, Kapitelwahl, Lernmodus, Prüfung, Auswertung, Urkunde, Briefing
│  └─ state/                 ← Fortschritt, Einstellungen, Hausregeln
├─ scripts/validate-questions.ts  ← prüft alle Kartenfragen mit dem Evaluator
└─ tests/
```

### 7.3 Hand-Bewertung (Kernstück)
- Eigene Implementierung (keine ungeprüfte Fremdbibliothek), Ausgabe: Handklasse, Rangvektor für Vergleiche und die fünf gewerteten Karten (für die Erklärungstexte und den `pick-cards`-Typ).
- **Pflicht-Tests:** Wheel; keine Straße um die Ecke; Flush gegen Flush (höchste Karte bis zur fünften); drei Paare auf 7 Karten → nur die zwei höchsten plus bester Kicker; zwei Drillinge → Full House; Board spielt → Split; Vierling auf dem Board → Kicker entscheidet; Straight Flush vs. höhere normale Straße.
- **Plausibilitätstest:** Über alle 2.598.960 Fünferhände müssen die Häufigkeiten stimmen (z. B. 40 Straight Flushes inkl. 4 Royal Flushes, 624 Vierlinge, 3.744 Full Houses, 5.108 Flushes, 10.200 Straßen, 54.912 Drillinge, 123.552 zwei Paare, 1.098.240 ein Paar, 1.302.540 High Card).

### 7.4 Prüfungslogik
```
bestanden = (Summe Fehlerpunkte ≤ 10) UND (Anzahl falscher Fragen mit showdownError < 2)
```
- Eine Frage gilt nur als richtig, wenn genau die richtigen Kästchen angekreuzt sind.
- Fragenauswahl der Simulation: gewichtet nach Kapiteln (Kapitel 2 und 4 mit mindestens je 4 Fragen), möglichst viele noch nicht grüne Fragen.
- Timer optional (Standard aus; „Prüfungsmodus streng" mit 30 Minuten).

### 7.5 Hausregeln-Konfiguration (für euren Abend)
```json
{
  "startStack": 10000,
  "blindLevels": [[25,50,0],[50,100,0],[75,150,0],[100,200,200],[150,300,300]],
  "levelMinutes": 20,
  "anteType": "bb-ante",
  "rebuy": { "allowed": true, "untilLevel": 4 },
  "tables": 2,
  "seatsPerTable": 8,
  "payouts": [50, 30, 20]
}
```
Daraus erzeugt das Briefing: Stack in BB pro Level, M-Ratio pro Level, ab welchem Level „Push or Fold" droht, und rund 10 passende Fragen.

### 7.6 Barrierefreiheit
Tastaturbedienung (1–4 für Antworten, Enter für Weiter), ausreichende Kontraste, Karten mit `aria-label` („Herz-Ass"), Animationen abschaltbar.

---

## 8. Umsetzungsphasen

| Phase | Inhalt | Abnahme |
|---|---|---|
| **1 – Fundament** | Projekt-Setup, Kartenmodell, Evaluator mit allen Pflicht-Tests, SVG-Karten | Alle Tests grün inkl. Häufigkeitstest |
| **2 – Fragebogen** | Fragetypen `single`, `multi`, `number`; Lernmodus; die Fragen aus Abschnitt 5; Validierungsskript | Alle Startfragen spielbar, Validierung grün |
| **3 – Prüfung** | Prüfungssimulation, Fehlerpunkte, Showdown-Fehler, Auswertung, Ampel, Fehlertraining | Bestehen/Nichtbestehen korrekt in Testfällen |
| **4 – Trainingsplatz** | Generatoren, `pick-cards`, `order`, `table` | 1.000 generierte Aufgaben je Typ fehlerfrei (automatischer Test) |
| **5 – Grafik** | Higgsfield-Assets einbauen, Maskottchen-Kommentare, Urkunde, Abzeichen | Optik auf Desktop, Tablet und Smartphone geprüft |
| **6 – Ausbau** | Katalog auf 250–300 Fragen, Final-Table-Prüfung, Hausregeln-Briefing, Export/Import | Vollständiger Probedurchlauf |

---

## 9. Startprompt für Claude Code

> Lies `docs/KONZEPT.md` vollständig. Wir bauen „Der Pokerschein", ein Browser-Lernspiel im Stil der Führerschein-Theorieprüfung für No-Limit Texas Hold'em. Arbeite die Phasen aus Abschnitt 8 der Reihe nach ab und halte nach jeder Phase an, damit ich testen kann.
>
> Beginne mit Phase 1: Richte ein Vite-+-React-+-TypeScript-Projekt mit Vitest ein, implementiere `src/engine/cards.ts` und `src/engine/evaluator.ts` und schreibe alle Pflicht-Tests aus Abschnitt 7.3, einschließlich des Häufigkeitstests über alle 2.598.960 Fünferhände. Baue dann eine SVG-Karten-Komponente und eine kleine Testseite, die zufällige Boards mit zwei Händen zeigt und den Gewinner samt der gewerteten fünf Karten anzeigt.
>
> Regeln: Karten werden immer im Code gerendert, nie als Bild. Jede Frage mit Karten muss das Validierungsskript bestehen. Schreibe Inhalte auf Deutsch. Erfinde keine Wahrscheinlichkeiten oder Push/Fold-Tabellen – rechne sie nach oder formuliere als Faustregel. Lege eine `CLAUDE.md` mit den wichtigsten Regeln dieses Konzepts an.

---

## 10. Offene Entscheidungen (vor dem Start kurz klären)
1. **Name:** „Der Pokerschein" als Arbeitstitel – oder anders?
2. **Nur für dich oder für die ganze Runde?** Wenn alle Mitspieler üben sollen: Rangliste per Export-Code oder einfach jeder für sich.
3. **Hausregeln eures Abends** (Startstack, Blinds, Rebuys, Auszahlung) – dann kann das Briefing direkt mit echten Werten gebaut werden.
4. **Higgsfield-Budget** für diese Assets.
