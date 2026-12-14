/**
 * Glossar der Fachbegriffe für die Hover-Erläuterungen in den Fragen.
 * Regeln für Einträge: Deutsch, ein bis zwei Sätze, keine Zahlen zu Wahrscheinlichkeiten oder Ranglisten
 * (die Erläuterung soll erklären, nicht Antworten verraten – Test in tests/glossary.test.ts).
 * `patterns`: reguläre Ausdrücke (ohne Wortgrenzen, die setzt matchTerms), längere Begriffe zuerst gefunden.
 */
export interface GlossaryEntry {
  id: string;
  term: string;
  patterns: string[];
  text: string;
}

export const GLOSSARY: GlossaryEntry[] = [
  // Ablauf und Tisch
  { id: 'button', term: 'Button', patterns: ['Dealer-Button', 'Button'], text: 'Scheibe, die den (gedachten) Geber markiert. Nach ihr richten sich die Blinds und die Reihenfolge beim Setzen.' },
  { id: 'dead-button', term: 'Dead Button', patterns: ['Dead Button'], text: 'Regel für den Fall, dass ein Spieler ausscheidet: Der Button kann auf einem leeren Platz stehen bleiben, damit niemand einen Blind überspringt.' },
  { id: 'small-blind', term: 'Small Blind', patterns: ['Small[- ]Blinds?'], text: 'Der kleinere der beiden Pflichteinsätze vor dem Austeilen; bei mehr als zwei Spielern setzt ihn der Spieler links vom Button.' },
  { id: 'big-blind', term: 'Big Blind', patterns: ['Big[- ]Blinds?'], text: 'Der größere der beiden Pflichteinsätze vor dem Austeilen. Er dient auch als Maßeinheit für Stacks („Big Blinds", BB).' },
  { id: 'bb', term: 'BB', patterns: ['BB'], text: 'Abkürzung für Big Blind – oft auch als Maßeinheit: „20 BB" heißt ein Stack von zwanzig Big Blinds.' },
  { id: 'blinds', term: 'Blinds', patterns: ['Blinds?'], text: 'Die beiden Pflichteinsätze (Small Blind und Big Blind) vor dem Austeilen. Sie sorgen dafür, dass in jeder Hand etwas im Pot liegt.' },
  { id: 'bb-ante', term: 'BB-Ante', patterns: ['BB-Ante', 'Big-Blind-Ante'], text: 'Ante-Variante, bei der der Big Blind die Ante für den ganzen Tisch auf einmal zahlt – spart Zeit beim Einsammeln.' },
  { id: 'ante', term: 'Ante', patterns: ['Antes?'], text: 'Zusätzlicher Pflichteinsatz, der vor dem Austeilen in den Pot kommt (meist ab einem späteren Level im Turnier).' },
  { id: 'straddle', term: 'Straddle', patterns: ['Straddles?'], text: 'Freiwilliger zusätzlicher Blind vor dem Austeilen, meist vom Spieler links vom Big Blind.' },
  { id: 'utg', term: 'UTG', patterns: ['UTG', 'Under the Gun'], text: '„Under the Gun": der Platz direkt links vom Big Blind. Er handelt vor dem Flop als Erster.' },
  { id: 'hijack', term: 'Hijack', patterns: ['Hijack'], text: 'Der Platz zwei Sitze rechts vom Button.' },
  { id: 'cutoff', term: 'Cutoff', patterns: ['Cutoff'], text: 'Der Platz direkt rechts vom Button.' },
  { id: 'preflop', term: 'Preflop', patterns: ['[Pp]reflop'], text: 'Die erste Setzrunde, nachdem jeder seine zwei verdeckten Karten bekommen hat und bevor der Flop kommt.' },
  { id: 'flop', term: 'Flop', patterns: ['Flops?'], text: 'Die ersten drei offenen Gemeinschaftskarten in der Tischmitte.' },
  { id: 'turn', term: 'Turn', patterns: ['Turn'], text: 'Die vierte offene Gemeinschaftskarte.' },
  { id: 'river', term: 'River', patterns: ['River'], text: 'Die fünfte und letzte offene Gemeinschaftskarte.' },
  { id: 'board', term: 'Board', patterns: ['Boards?'], text: 'Die offenen Gemeinschaftskarten in der Tischmitte, die alle Spieler nutzen dürfen.' },
  { id: 'showdown', term: 'Showdown', patterns: ['Showdown'], text: 'Das Aufdecken der Hände am Ende, wenn nach der letzten Setzrunde noch mindestens zwei Spieler im Pot sind.' },
  { id: 'muck', term: 'Muck', patterns: ['Muck', '[Mm]ucken', '[Mm]uckt'], text: 'Der Stapel abgeworfener Karten; „mucken" heißt, die eigene Hand verdeckt wegzuwerfen.' },
  { id: 'misdeal', term: 'Misdeal', patterns: ['Misdeal'], text: 'Fehlerhaftes Austeilen, nach dem die Hand neu gegeben wird.' },
  { id: 'heads-up', term: 'Heads-up', patterns: ['Heads-[Uu]p'], text: 'Nur noch zwei Spieler – in einer Hand oder am ganzen Tisch.' },
  { id: 'stack', term: 'Stack', patterns: ['Stacks?'], text: 'Die Chips, die ein Spieler vor sich liegen hat.' },
  { id: 'shortstack', term: 'Shortstack', patterns: ['Shortstacks?'], text: 'Ein Spieler mit wenigen Chips im Verhältnis zu den Blinds.' },
  // Aktionen
  { id: 'check-raise', term: 'Check-Raise', patterns: ['Check-Raise'], text: 'Erst checken und, wenn ein Gegner setzt, dann erhöhen.' },
  { id: 'check', term: 'Check', patterns: ['Check', '[Cc]hecken', '[Cc]heckt'], text: 'Schieben, ohne etwas zu setzen – nur möglich, solange in der laufenden Setzrunde kein Einsatz offen ist, den man bezahlen müsste.' },
  { id: 'call', term: 'Call', patterns: ['Calls?', '[Cc]allen', '[Cc]allt'], text: 'Mitgehen: den aktuellen Einsatz ausgleichen, ohne zu erhöhen.' },
  { id: 'fold', term: 'Fold', patterns: ['Fold', '[Ff]olden', '[Ff]oldet', '[Gg]efoldet'], text: 'Aussteigen: die Hand abwerfen und auf den Pot verzichten.' },
  { id: '3-bet', term: '3-Bet', patterns: ['3-Bet'], text: 'Die erste Re-Raise vor dem Flop: Auf eine Erhöhung folgt eine weitere Erhöhung.' },
  { id: 're-raise', term: 'Re-Raise', patterns: ['Re-Raise'], text: 'Eine Erhöhung auf eine Erhöhung.' },
  { id: 'raise', term: 'Raise', patterns: ['Raise'], text: 'Erhöhen: mehr setzen als der aktuelle Einsatz.' },
  { id: 'value-bet', term: 'Value Bet', patterns: ['Value Bets?'], text: 'Ein Einsatz mit einer starken Hand, der von schlechteren Händen bezahlt werden soll.' },
  { id: 'bet', term: 'Bet', patterns: ['Bet'], text: 'Einsatz: der erste Einsatz in einer Setzrunde.' },
  { id: 'limp', term: 'Limp', patterns: ['Limps?', '[Ll]impen', '[Ll]impt'], text: 'Vor dem Flop nur den Big Blind mitgehen, statt zu erhöhen.' },
  { id: 'all-in', term: 'All-in', patterns: ['All-[Ii]n'], text: 'Alle eigenen Chips setzen. Wer all-in ist, kann nicht mehr handeln und spielt nur um den Teil des Pots, den er abdecken kann.' },
  { id: 'push', term: 'Push or Fold', patterns: ['Push[- ]or[- ]Fold', 'Push'], text: 'Spielweise mit kleinem Stack: entweder alles setzen (pushen) oder aussteigen – ohne kleine Erhöhungen.' },
  { id: 'semi-bluff', term: 'Semi-Bluff', patterns: ['Semi-Bluffs?'], text: 'Ein Bluff mit einer Hand, die sich noch verbessern kann (z. B. einem Draw).' },
  { id: 'bluff', term: 'Bluff', patterns: ['Bluffs?', '[Bb]luffen', '[Bb]lufft'], text: 'Setzen oder erhöhen mit einer schwachen Hand, damit bessere Hände aussteigen.' },
  { id: 'hero-call', term: 'Hero Call', patterns: ['Hero Call'], text: 'Ein Call mit einer schwachen Hand, weil man einen Bluff vermutet.' },
  { id: 'slowroll', term: 'Slowroll', patterns: ['Slowroll'], text: 'Die gewinnende Hand am Showdown absichtlich langsam zeigen – gilt als grob unhöflich.' },
  // Pots
  { id: 'pot-odds', term: 'Pot Odds', patterns: ['Pot Odds', 'Pot-Odds'], text: 'Das Verhältnis zwischen dem, was du zum Mitgehen zahlen musst, und dem, was im Pot liegt. Daraus folgt, wie oft du gewinnen musst, damit sich ein Call lohnt.' },
  { id: 'implied-odds', term: 'Implied Odds', patterns: ['Implied Odds'], text: 'Pot Odds unter Einbeziehung der Chips, die man später noch gewinnen kann, wenn die Hand trifft.' },
  { id: 'side-pot', term: 'Side Pot', patterns: ['Side[- ]Pots?', 'Nebenpots?'], text: 'Zusätzlicher Pot für Einsätze, die ein All-in-Spieler nicht mehr abdecken kann. Um ihn spielen nur die Spieler, die darin eingezahlt haben.' },
  { id: 'main-pot', term: 'Hauptpot', patterns: ['Hauptpots?', 'Main Pot'], text: 'Der Pot, um den alle noch beteiligten Spieler spielen – auch der All-in-Spieler.' },
  { id: 'split-pot', term: 'Split Pot', patterns: ['Split[- ]Pots?', 'Split'], text: 'Bei gleich starken Händen wird der Pot zwischen den Gewinnern geteilt.' },
  { id: 'pot', term: 'Pot', patterns: ['Pots?'], text: 'Alle Einsätze der Hand in der Tischmitte, um die gespielt wird.' },
  { id: 'rake', term: 'Rake', patterns: ['Rake'], text: 'Gebühr, die der Veranstalter aus dem Pot oder vom Buy-in einbehält.' },
  // Hände und Draws
  { id: 'nuts', term: 'Nuts', patterns: ['Nuts'], text: 'Die bestmögliche Hand auf dem aktuellen Board.' },
  { id: 'kicker', term: 'Kicker', patterns: ['Kicker'], text: 'Beikarte, die bei gleich hohem Paar (oder gleicher Handklasse) über den Sieger entscheidet.' },
  { id: 'pocket-pair', term: 'Pocket Pair', patterns: ['Pocket Pairs?', 'Pocket Aces', 'Pocket-Paar'], text: 'Ein Paar aus den eigenen beiden verdeckten Karten.' },
  { id: 'overpair', term: 'Overpair', patterns: ['Overpairs?'], text: 'Ein Pocket Pair, das höher ist als jede Karte auf dem Board.' },
  { id: 'top-pair', term: 'Top Pair', patterns: ['Top Pair'], text: 'Ein Paar mit der höchsten Karte auf dem Board.' },
  { id: 'overcards', term: 'Overcards', patterns: ['Overcards?'], text: 'Eigene Karten, die höher sind als alle Karten auf dem Board.' },
  { id: 'set', term: 'Set', patterns: ['Sets?'], text: 'Ein Drilling aus einem Pocket Pair und einer passenden Karte auf dem Board.' },
  { id: 'trips', term: 'Trips', patterns: ['Trips'], text: 'Ein Drilling aus einer eigenen Karte und einem Paar auf dem Board.' },
  { id: 'wheel', term: 'Wheel', patterns: ['Wheel'], text: 'Die niedrigste Straße A-2-3-4-5; das Ass zählt hier als niedrigste Karte.' },
  { id: 'broadway', term: 'Broadway', patterns: ['Broadway'], text: 'Die höchste Straße T-J-Q-K-A; „Broadway-Karten" sind die Karten von Zehn bis Ass.' },
  { id: '[Ss]uited', term: '[Ss]uited', patterns: ['[Ss]uited'], text: 'Beide Startkarten haben dieselbe Farbe (z. B. A♠ K♠).' },
  { id: '[Oo]ffsuit', term: '[Oo]ffsuit', patterns: ['[Oo]ffsuit'], text: 'Die beiden Startkarten haben verschiedene Farben.' },
  { id: 'flush-draw', term: 'Flush-Draw', patterns: ['Flush-Draws?', 'Flushdraws?'], text: 'Vier Karten einer Farbe – eine weitere Karte dieser Farbe ergibt einen Flush.' },
  { id: 'open-ender', term: 'Open-Ender', patterns: ['Open-Ender', 'Open-End(?:ed)?[- ]Straight[- ]Draw', 'OESD'], text: 'Vier Karten in Folge, die an beiden Enden zur Straße ergänzt werden können.' },
  { id: 'gutshot', term: 'Gutshot', patterns: ['Gutshots?', 'Inside[- ]Straight[- ]Draw'], text: 'Straßen-Draw, bei dem genau ein Rang in der Mitte fehlt.' },
  { id: 'backdoor', term: 'Backdoor', patterns: ['Backdoor(?:-Draws?)?'], text: 'Ein Draw, der sowohl Turn als auch River braucht, um fertig zu werden.' },
  { id: 'draw', term: 'Draw', patterns: ['Draws?'], text: 'Eine noch unfertige Hand, die mit der richtigen Karte stark wird (z. B. ein Flush- oder Straßen-Draw).' },
  { id: 'outs', term: 'Outs', patterns: ['Outs?'], text: 'Die noch unbekannten Karten, die deine Hand zur (vermutlich) besten machen.' },
  { id: 'fold-equity', term: 'Fold Equity', patterns: ['Fold Equity'], text: 'Der zusätzliche Wert eines Einsatzes, der daher kommt, dass der Gegner aussteigen könnte.' },
  { id: 'equity', term: 'Equity', patterns: ['Equity'], text: 'Dein Anteil am Pot, gemessen an deiner Gewinnchance, wenn alle Karten bis zum Ende ausgeteilt würden.' },
  { id: 'ev', term: 'EV', patterns: ['EV', 'Erwartungswert'], text: 'Erwartungswert: was eine Entscheidung im Durchschnitt über viele Wiederholungen gewinnt oder verliert.' },
  { id: 'rainbow', term: 'Rainbow', patterns: ['Rainbow'], text: 'Ein Flop mit drei verschiedenen Farben – kein Flush-Draw möglich.' },
  { id: 'cooler', term: 'Cooler', patterns: ['Coolers?'], text: 'Eine Hand, in der zwei sehr starke Hände aufeinandertreffen und der Verlierer kaum aussteigen konnte.' },
  { id: 'bad-beat', term: 'Bad Beat', patterns: ['Bad Beats?'], text: 'Eine deutlich führende Hand verliert, weil der Gegner mit wenigen Outs noch trifft.' },
  // Spieler und Verhalten
  { id: 'tilt', term: 'Tilt', patterns: ['Tilt'], text: 'Emotionale Verfassung (meist nach Verlusten), in der man schlechter spielt als sonst.' },
  { id: 'tell', term: 'Tell', patterns: ['Tells?'], text: 'Verhalten, das unabsichtlich etwas über die eigene Hand verrät.' },
  { id: 'calling-station', term: 'Calling Station', patterns: ['Calling Stations?'], text: 'Ein Spieler, der sehr oft mitgeht und selten aussteigt.' },
  { id: 'fish', term: 'Fish', patterns: ['Fish'], text: 'Umgangssprachlich: ein schwacher, unerfahrener Spieler.' },
  { id: 'reg', term: 'Reg', patterns: ['Regs?'], text: 'Umgangssprachlich: ein Stammspieler („Regular").' },
  // Turnier
  { id: 'final-table', term: 'Final Table', patterns: ['Final Table'], text: 'Der letzte Tisch eines Turniers, an dem alle verbliebenen Spieler sitzen.' },
  { id: 'bubble', term: 'Bubble', patterns: ['Bubble'], text: 'Phase kurz vor den bezahlten Plätzen: Wer jetzt ausscheidet, geht leer aus.' },
  { id: 'hand-for-hand', term: 'Hand for Hand', patterns: ['Hand[- ]for[- ]Hand'], text: 'Spielweise auf der Bubble: Alle Tische beginnen jede Hand gleichzeitig, damit niemand absichtlich auf Zeit spielt.' },
  { id: 'icm', term: 'ICM', patterns: ['ICM'], text: '„Independent Chip Model": rechnet Turnierchips in ihren Anteil am Preisgeld um. Chips gewinnen ist dabei weniger wert, als Chips verlieren kostet.' },
  { id: 'm-ratio', term: 'M-Ratio', patterns: ['M-Ratio', 'M-Wert'], text: 'Stack geteilt durch die Kosten einer Runde (Blinds plus alle Antes): wie viele Runden man ohne Spielen überlebt.' },
  { id: 'chip-race', term: 'Chip Race', patterns: ['Chip Race'], text: 'Verfahren zum Entfernen kleiner Chips, wenn sie nicht mehr gebraucht werden: Restchips werden eingetauscht oder ausgelost.' },
  { id: 'rebuy', term: 'Rebuy', patterns: ['Rebuys?', 'Re-Entry'], text: 'Nachkaufen von Chips (gegen ein weiteres Buy-in), meist nur bis zu einem bestimmten Level erlaubt.' },
  { id: 'add-on', term: 'Add-on', patterns: ['Add-ons?'], text: 'Einmaliger zusätzlicher Chipkauf, meist am Ende der Rebuy-Phase.' },
  { id: 'buy-in', term: 'Buy-in', patterns: ['Buy-ins?'], text: 'Startgeld, mit dem man sich in ein Turnier einkauft.' },
  { id: 'freeroll', term: 'Freeroll', patterns: ['Freeroll'], text: 'Ein Turnier ohne Startgeld, bei dem es trotzdem Preise gibt.' },
  { id: 'level', term: 'Level', patterns: ['Levels?'], text: 'Zeitabschnitt im Turnier mit festen Blinds; danach steigen die Blinds.' },
  { id: 'tda', term: 'TDA', patterns: ['TDA'], text: 'Tournament Directors Association: Verband, dessen Regelwerk die meisten Turniere weltweit nutzen.' },
];

const BY_ID = new Map(GLOSSARY.map((e) => [e.id, e]));
export const glossaryEntry = (id: string) => BY_ID.get(id);

export interface TermMatch {
  start: number;
  end: number;
  id: string;
}

/** Ein großer regulärer Ausdruck, längere Muster zuerst (z. B. „Pot Odds" vor „Pot"). */
const ALL = GLOSSARY.flatMap((e) => e.patterns.map((p) => ({ p, id: e.id }))).sort((a, b) => b.p.length - a.p.length);
const RE = new RegExp(`(?<![\\p{L}\\p{N}-])(?:${ALL.map((x, i) => `(?<g${i}>${x.p})`).join('|')})(?![\\p{L}\\p{N}]|-[\\p{L}])`, 'gu');

/** Findet alle Glossarbegriffe in einem Text (ohne Überschneidungen). */
export function matchTerms(text: string): TermMatch[] {
  const out: TermMatch[] = [];
  for (const m of text.matchAll(RE)) {
    const groups = m.groups ?? {};
    const k = Object.keys(groups).find((g) => groups[g] !== undefined);
    if (!k) continue;
    out.push({ start: m.index!, end: m.index! + m[0].length, id: ALL[Number(k.slice(1))].id });
  }
  return out;
}

/**
 * Begriffe, nach denen die Frage gerade fragt – für sie keine Erläuterung, sonst wäre die Antwort verraten:
 * - Begriffe in „Anführungszeichen" im Fragetext,
 * - Begriffe, deren ID in den Tags der Frage steht,
 * - im Kapitel 12 (Fachbegriffe) und bei Fragen wie „Was ist …", „Wie nennt man …", „Welche Aussagen zu …"
 *   alle Begriffe im Fragetext,
 * - zusätzlich alles in `glossaryOff` der Frage.
 */
const DEFINING = /^(?:Was (?:ist|sind|bedeutet|bedeuten|versteht|heißt|meint)|Wie (?:nennt|heißt|heißen)|Welche Aussagen)\b/;

export function targetedTerms(q: { question: string; chapter: number; tags?: string[]; glossaryOff?: string[] }): Set<string> {
  const off = new Set<string>(q.glossaryOff ?? []);
  for (const t of q.tags ?? []) if (BY_ID.has(t)) off.add(t);
  for (const m of q.question.matchAll(/„([^“"]+)[“"]/g)) for (const t of matchTerms(m[1])) off.add(t.id);
  if (q.chapter === 12 || DEFINING.test(q.question)) for (const t of matchTerms(q.question)) off.add(t.id);
  return off;
}
