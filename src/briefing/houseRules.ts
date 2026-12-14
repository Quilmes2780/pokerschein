/**
 * Turnier-Briefing (Konzept 1.2 Nr. 6, 7.5): Hausregeln eintragen → Spickzettel und passende Fragen.
 *
 * Alle Zahlen werden hier aus den eingetragenen Regeln berechnet (keine erfundenen Werte).
 * „Push or Fold" ist eine Faustregel (Konzept 08-003: unter etwa 10–15 BB) – so wird es auch angezeigt.
 */
import type { ChoiceQuestion, NumberQuestion, Question } from '../data/types';

export type AnteType = 'none' | 'bb-ante' | 'classic';

/** [Small Blind, Big Blind, Ante]; Ante: bei „bb-ante" der Betrag, den der Big Blind für alle zahlt, bei „classic" je Spieler. */
export type BlindLevel = [number, number, number];

export interface HouseRules {
  startStack: number;
  blindLevels: BlindLevel[];
  levelMinutes: number;
  anteType: AnteType;
  rebuy: { allowed: boolean; untilLevel: number };
  /** Erwartete Spielerzahl am Abend. */
  players: number;
  tables: number;
  seatsPerTable: number;
  /** Auszahlung in Prozent des Preisgelds, Platz 1 zuerst. */
  payouts: number[];
  /** Buy-in in Euro (0 = keine Angabe). */
  buyIn: number;
}

/** Beispiel aus Konzept 7.5, ergänzt um Spielerzahl und Buy-in. */
export const DEFAULT_RULES: HouseRules = {
  startStack: 10000,
  blindLevels: [
    [25, 50, 0],
    [50, 100, 0],
    [75, 150, 0],
    [100, 200, 200],
    [150, 300, 300],
    [200, 400, 400],
    [300, 600, 600],
    [400, 800, 800],
  ],
  levelMinutes: 20,
  anteType: 'bb-ante',
  rebuy: { allowed: true, untilLevel: 4 },
  players: 14,
  tables: 2,
  seatsPerTable: 8,
  payouts: [50, 30, 20],
  buyIn: 20,
};

/** Unterhalb dieser Stackgröße (in BB) beginnt laut Faustregel die Push-or-Fold-Zone. */
export const PUSH_FOLD_BB = 15;
/** Ab hier wird es eng: Stack unter 25 BB (Faustregel für „Stack wird kurz"). */
export const SHORT_BB = 25;

export function validateRules(r: HouseRules): string[] {
  const errors: string[] = [];
  const posInt = (x: number) => Number.isInteger(x) && x > 0;
  if (!posInt(r.startStack)) errors.push('Der Startstack muss eine positive ganze Zahl sein.');
  if (r.blindLevels.length === 0) errors.push('Mindestens ein Blindlevel eintragen.');
  r.blindLevels.forEach(([sb, bb, ante], i) => {
    const n = i + 1;
    if (!posInt(sb) || !posInt(bb)) errors.push(`Level ${n}: Small und Big Blind müssen positive ganze Zahlen sein.`);
    else if (sb >= bb) errors.push(`Level ${n}: Der Small Blind muss kleiner als der Big Blind sein.`);
    if (!Number.isInteger(ante) || ante < 0) errors.push(`Level ${n}: Die Ante muss 0 oder eine positive ganze Zahl sein.`);
    if (i > 0 && bb < r.blindLevels[i - 1][1]) errors.push(`Level ${n}: Der Big Blind ist kleiner als im Level davor.`);
  });
  if (!posInt(r.levelMinutes)) errors.push('Die Leveldauer muss eine positive Zahl von Minuten sein.');
  if (!posInt(r.tables)) errors.push('Mindestens ein Tisch.');
  if (!Number.isInteger(r.seatsPerTable) || r.seatsPerTable < 2 || r.seatsPerTable > 10)
    errors.push('Plätze pro Tisch: 2 bis 10.');
  if (!Number.isInteger(r.players) || r.players < 2) errors.push('Mindestens zwei Spieler.');
  else if (r.players > r.tables * r.seatsPerTable)
    errors.push(`${r.players} Spieler passen nicht an ${r.tables} × ${r.seatsPerTable} Plätze.`);
  if (r.rebuy.allowed && (!posInt(r.rebuy.untilLevel) || r.rebuy.untilLevel > r.blindLevels.length))
    errors.push('Rebuy: Das letzte Rebuy-Level muss eines der eingetragenen Level sein.');
  if (r.payouts.length === 0) errors.push('Mindestens einen bezahlten Platz eintragen.');
  if (r.payouts.some((p) => !(p > 0))) errors.push('Auszahlungsanteile müssen positiv sein.');
  const sum = r.payouts.reduce((a, b) => a + b, 0);
  if (r.payouts.length && Math.abs(sum - 100) > 1e-9) errors.push(`Die Auszahlung ergibt ${fmt(sum)} % statt 100 %.`);
  if (r.payouts.some((p, i) => i > 0 && p > r.payouts[i - 1])) errors.push('Ein schlechterer Platz bekommt mehr als ein besserer.');
  if (Number.isInteger(r.players) && r.payouts.length >= r.players) errors.push('Es werden mehr Plätze bezahlt, als Spieler da sind.');
  if (!(r.buyIn >= 0)) errors.push('Das Buy-in darf nicht negativ sein.');
  return errors;
}

/** Ante-Summe einer Runde an einem vollen Tisch der eingetragenen Größe (für die M-Ratio). */
export function antePerRound(r: HouseRules, ante: number): number {
  if (r.anteType === 'none') return 0;
  if (r.anteType === 'bb-ante') return ante;
  return ante * r.seatsPerTable;
}

export const round1 = (x: number) => Math.round(10 * x) / 10;

export interface LevelRow {
  level: number;
  sb: number;
  bb: number;
  ante: number;
  /** Minuten nach Turnierstart, zu denen das Level beginnt. */
  startMinute: number;
  /** Startstack in BB, auf eine Nachkommastelle. */
  stackBB: number;
  /** M-Ratio des Startstacks, auf eine Nachkommastelle. */
  m: number;
  zone: 'tief' | 'kurz' | 'push-fold';
}

export function levelRows(r: HouseRules): LevelRow[] {
  return r.blindLevels.map(([sb, bb, ante], i) => {
    const stackBB = round1(r.startStack / bb);
    const exact = r.startStack / bb;
    return {
      level: i + 1,
      sb,
      bb,
      ante,
      startMinute: i * r.levelMinutes,
      stackBB,
      m: round1(r.startStack / (sb + bb + antePerRound(r, ante))),
      zone: exact <= PUSH_FOLD_BB ? 'push-fold' : exact < SHORT_BB ? 'kurz' : 'tief',
    };
  });
}

/** Erstes Level, in dem der (unveränderte) Startstack höchstens PUSH_FOLD_BB Big Blinds groß ist. */
export function firstPushFoldLevel(r: HouseRules): LevelRow | undefined {
  return levelRows(r).find((l) => l.zone === 'push-fold');
}

export interface BriefingFacts {
  rows: LevelRow[];
  pushFold?: LevelRow;
  totalChips: number;
  prizePool: number;
  payoutEuro: number[];
  paidPlaces: number;
  /** Bei so vielen verbliebenen Spielern ist die Bubble (einer mehr als bezahlt wird). */
  bubbleAt: number;
  /** Bei so vielen verbliebenen Spielern passen alle an einen Tisch (nur bei mehreren Tischen). */
  finalTableAt?: number;
  /** Turnierdauer bis zum Ende des letzten eingetragenen Levels in Minuten. */
  scheduleMinutes: number;
}

export function briefingFacts(r: HouseRules): BriefingFacts {
  const prizePool = r.players * r.buyIn;
  return {
    rows: levelRows(r),
    pushFold: firstPushFoldLevel(r),
    totalChips: r.players * r.startStack,
    prizePool,
    // Auf ganze Euro gerundet – der Spickzettel weist darauf hin
    payoutEuro: r.payouts.map((p) => Math.round((prizePool * p) / 100)),
    paidPlaces: r.payouts.length,
    bubbleAt: r.payouts.length + 1,
    finalTableAt: r.tables > 1 ? Math.min(r.seatsPerTable, r.players) : undefined,
    scheduleMinutes: r.blindLevels.length * r.levelMinutes,
  };
}

// ---------- Text-Helfer ----------

export const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
export const minutesText = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h === 0 ? `${m} Minuten` : `${h}:${String(m).padStart(2, '0')} h`;
};
export function anteText(r: HouseRules, ante: number): string {
  if (r.anteType === 'none' || ante === 0) return 'keine Ante';
  return r.anteType === 'bb-ante' ? `Big-Blind-Ante ${fmt(ante)}` : `Ante ${fmt(ante)} je Spieler`;
}

// ---------- Fragen zu eurer Struktur ----------

const base = { chapter: 8, stoff: 'klasseT' as const, tags: ['briefing'] };

function num(id: string, points: 2 | 3 | 4, question: string, answer: number, explanation: string, extra: Partial<NumberQuestion> = {}): NumberQuestion {
  return { ...base, id, points, type: 'number', question, answer, tolerance: 0, explanation, ...extra };
}

function single(id: string, points: 2 | 3 | 4, question: string, options: string[], correct: number, explanation: string): ChoiceQuestion {
  return {
    ...base,
    id,
    points,
    type: 'single',
    question,
    answers: options.map((text, i) => ({ text, correct: i === correct })),
    explanation,
  };
}

/** Gleichmäßig verteilte, eindeutige Auswahl (für Antwortoptionen aus Levels). */
function distinct<T>(xs: T[]): T[] {
  return [...new Set(xs)];
}

/**
 * Rund 10 Fragen zu genau dieser Struktur. Deterministisch (gleiche Regeln → gleiche Fragen).
 * Jede Frage muss validateQuestions(qs, { generated: true }) bestehen (Test in tests/briefing.test.ts).
 */
export function briefingQuestions(r: HouseRules): Question[] {
  const f = briefingFacts(r);
  const qs: Question[] = [];
  const rows = f.rows;
  const first = rows[0];

  // 1. Startstack in BB im ersten Level
  qs.push(
    stackQuestion('B-01', r, first, 'Turnierstart'),
  );

  // 2. Stack in BB in einem späteren Level (das Push-or-Fold-Level oder das letzte)
  const later = f.pushFold ?? rows[rows.length - 1];
  if (later.level !== first.level) qs.push(stackQuestion('B-02', r, later, `Level ${later.level}`));

  // 3. M-Ratio im ersten Level mit Ante (sonst im letzten Level)
  const withAnte = rows.find((l) => r.anteType !== 'none' && l.ante > 0) ?? rows[rows.length - 1];
  const ante = antePerRound(r, withAnte.ante);
  qs.push(
    num(
      'B-03',
      4,
      `Level ${withAnte.level} (${fmt(withAnte.sb)}/${fmt(withAnte.bb)}, ${anteText(r, withAnte.ante)}), voller Tisch mit ${r.seatsPerTable} Plätzen. Dein Stack ist noch der Startstack von ${fmt(r.startStack)}. Wie hoch ist deine M-Ratio (eine Nachkommastelle)?`,
      withAnte.m,
      `M = Stack ÷ (SB + BB + Antes einer Runde) = ${fmt(r.startStack)} ÷ (${fmt(withAnte.sb)} + ${fmt(withAnte.bb)} + ${fmt(ante)}) ≈ ${fmt(withAnte.m)}. So viele Runden überlebst du, ohne eine Hand zu spielen.`,
      { tolerance: 0.1, check: { kind: 'm-ratio', stack: r.startStack, sb: withAnte.sb, bb: withAnte.bb, antePerRound: ante } },
    ),
  );

  // 4. Ab welchem Level droht Push or Fold?
  if (f.pushFold && rows.length >= 2) {
    const pf = f.pushFold;
    const options = distinct([pf.level, pf.level - 1, pf.level + 1, pf.level - 2].filter((l) => l >= 1 && l <= rows.length)).slice(0, 4);
    const sorted = [...options].sort((a, b) => a - b);
    qs.push(
      single(
        'B-04',
        4,
        `Faustregel: Ab etwa ${PUSH_FOLD_BB} BB und weniger spielt man meist nur noch „Push or Fold". In welchem Level ist euer Startstack von ${fmt(r.startStack)} zum ersten Mal höchstens ${PUSH_FOLD_BB} BB wert, wenn du bis dahin keinen Chip gewonnen hast?`,
        sorted.map((l) => `Level ${l} (Big Blind ${fmt(rows[l - 1].bb)})`),
        sorted.indexOf(pf.level),
        `${fmt(r.startStack)} ÷ ${fmt(pf.bb)} = ${fmt(pf.stackBB)} BB in Level ${pf.level}.${pf.level > 1 ? ` Ein Level vorher sind es noch ${fmt(rows[pf.level - 2].stackBB)} BB.` : ''} Wer bis dahin nicht wächst, muss also spätestens jetzt aktiv werden.`,
      ),
    );
  }

  // 5. Wer zahlt die Ante?
  const anteOptions = [
    'Niemand – bei uns gibt es keine Ante',
    'Der Big Blind zahlt die Ante für den ganzen Tisch',
    'Jeder Spieler zahlt in jeder Hand eine eigene Ante',
  ];
  const anteCorrect = r.anteType === 'none' ? 0 : r.anteType === 'bb-ante' ? 1 : 2;
  qs.push(
    single(
      'B-05',
      3,
      'Wie wird bei eurem Turnier die Ante bezahlt?',
      anteOptions,
      anteCorrect,
      r.anteType === 'bb-ante'
        ? 'Bei der Big-Blind-Ante zahlt nur der Big Blind die Ante für alle – das spart Zeit beim Einsammeln. Sie zählt zum Pot, aber nicht zu seinem Einsatz in der Setzrunde.'
        : r.anteType === 'classic'
          ? 'Bei der klassischen Ante legt jeder Spieler vor jeder Hand einen kleinen Betrag in den Pot. Das macht die Pots größer und belohnt aktives Spiel.'
          : 'Ihr spielt ohne Ante – der Druck kommt allein über die steigenden Blinds.',
    ),
  );

  // 6. Rebuy
  if (r.rebuy.allowed) {
    const u = r.rebuy.untilLevel;
    const opts = distinct([u, u + 1, u - 1].filter((l) => l >= 1 && l <= rows.length));
    const options = [...opts.sort((a, b) => a - b).map((l) => `Bis zum Ende von Level ${l}`), 'Während des ganzen Turniers'];
    qs.push(
      single(
        'B-06',
        2,
        'Bis wann darf man sich bei euch nach dem Ausscheiden wieder einkaufen (Rebuy)?',
        options,
        options.indexOf(`Bis zum Ende von Level ${u}`),
        `Laut euren Hausregeln sind Rebuys bis zum Ende von Level ${u} erlaubt (nach ${minutesText(u * r.levelMinutes)} Spielzeit). Danach ist ein Ausscheiden endgültig.`,
      ),
    );
  } else {
    qs.push(
      single(
        'B-06',
        2,
        'Du scheidest in Level 1 aus. Darfst du dich bei euch wieder einkaufen?',
        ['Nein – bei uns gibt es keine Rebuys', 'Ja, bis zum Ende von Level 4', 'Ja, jederzeit'],
        0,
        'Laut euren Hausregeln gibt es keine Rebuys: Wer alle Chips verliert, ist raus. Gerade am Anfang lohnt sich deshalb kein unnötiges Risiko.',
      ),
    );
  }

  // 7. Wie viele Plätze werden bezahlt?
  qs.push(
    num(
      'B-07',
      2,
      'Wie viele Plätze werden bei eurem Turnier bezahlt?',
      f.paidPlaces,
      `Eure Auszahlung: ${r.payouts.map((p, i) => `Platz ${i + 1}: ${fmt(p)} %`).join(', ')}.`,
      { unit: 'Plätze' },
    ),
  );

  // 8. Bubble
  qs.push(
    num(
      'B-08',
      4,
      'Bei wie vielen verbliebenen Spielern seid ihr genau an der Bubble (der Nächste, der ausscheidet, geht leer aus)?',
      f.bubbleAt,
      `Bezahlt werden ${f.paidPlaces} Plätze. Bei ${f.bubbleAt} Spielern bekommt der Nächste, der ausscheidet, nichts – das ist die Bubble. Mittlere Stacks spielen hier meist vorsichtiger.`,
      { unit: 'Spieler' },
    ),
  );

  // 9. Final Table bilden
  if (f.finalTableAt !== undefined) {
    qs.push(
      num(
        'B-09',
        3,
        `Ihr startet an ${r.tables} Tischen mit je ${r.seatsPerTable} Plätzen. Bei wie vielen verbliebenen Spielern passen alle an einen Tisch, sodass der Final Table gebildet werden kann?`,
        f.finalTableAt,
        `Sobald nur noch ${f.finalTableAt} Spieler übrig sind, passen alle an einen Tisch mit ${r.seatsPerTable} Plätzen. Die Plätze werden dann meist neu ausgelost.`,
        { unit: 'Spieler' },
      ),
    );
  }

  // 10. Chips im Spiel
  qs.push(
    num(
      'B-10',
      2,
      `${r.players} Spieler starten mit je ${fmt(r.startStack)} Chips. Wie viele Chips sind ohne Rebuys insgesamt im Spiel?`,
      f.totalChips,
      `${r.players} × ${fmt(r.startStack)} = ${fmt(f.totalChips)}. Am Ende hat der Sieger alle Chips – der Durchschnittsstack wächst also mit jedem Ausscheiden.`,
      { unit: 'Chips' },
    ),
  );

  // 11. Preisgeld für Platz 1 (nur mit Buy-in)
  if (r.buyIn > 0) {
    qs.push(
      num(
        'B-11',
        2,
        `Buy-in ${fmt(r.buyIn)} €, ${r.players} Spieler, keine Rebuys gerechnet. Wie viel Euro bekommt der Sieger (${fmt(r.payouts[0])} %)?`,
        f.payoutEuro[0],
        `Preisgeld ${r.players} × ${fmt(r.buyIn)} € = ${fmt(f.prizePool)} €, davon ${fmt(r.payouts[0])} % ≈ ${fmt(f.payoutEuro[0])} € (auf ganze Euro gerundet).`,
        { unit: '€', tolerance: 1 },
      ),
    );
  }

  return qs;
}

function stackQuestion(id: string, r: HouseRules, l: LevelRow, when: string): NumberQuestion {
  const exact = r.startStack / l.bb;
  const integer = Number.isInteger(exact);
  return num(
    id,
    4,
    `${when}: Blinds ${fmt(l.sb)}/${fmt(l.bb)}. Du hast den Startstack von ${fmt(r.startStack)} Chips. Wie viele Big Blinds sind das${integer ? '' : ' (auf ganze BB gerundet)'}?`,
    integer ? exact : Math.round(exact),
    `${fmt(r.startStack)} ÷ ${fmt(l.bb)} = ${fmt(l.stackBB)} BB.${l.zone === 'push-fold' ? ` Faustregel: Unter etwa ${PUSH_FOLD_BB} BB spielt man meist Push or Fold.` : l.zone === 'kurz' ? ' Der Stack wird kurz – jetzt zählt jede gestohlene Blindrunde.' : ' Genug Spielraum, um mit Position und guten Händen zu spielen.'}`,
    integer ? { unit: 'BB', check: { kind: 'stack-bb', stack: r.startStack, bb: l.bb } } : { unit: 'BB', tolerance: 0.5 },
  );
}
