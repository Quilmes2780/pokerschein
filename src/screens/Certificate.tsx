import { useEffect, useMemo, useState } from 'react';
import { asset } from '../assets';
import { ALL_QUESTIONS } from '../data/questions';
import { MAX_ERROR_POINTS } from '../exam/exam';
import { navigate } from '../router';
import { useProgress } from '../state/ProgressContext';
import { type Badge, computeBadges } from '../state/badges';
import type { ExamRecord } from '../state/progress';
import { Mascot } from '../components/Mascot';

/**
 * Pokerschein-Urkunde (Konzept 1.3): per Canvas erzeugt, mit Name, Datum, Fehlerpunkten und Abzeichen.
 * Hintergrund von Higgsfield (ohne Text) – alle Texte werden hier im Code darübergelegt.
 */
const NAME_KEY = 'pokerschein.name.v1';

function loadName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}
function saveName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    /* Speichern nicht möglich – Name gilt nur für diese Sitzung */
  }
}

/** Beste bestandene Prüfung: wenigste Fehlerpunkte, bei Gleichstand die früheste. */
export function bestPassedExam(exams: ExamRecord[]): ExamRecord | undefined {
  return exams
    .filter((e) => e.passed)
    .reduce<ExamRecord | undefined>((best, e) => (!best || e.errorPoints < best.errorPoints ? e : best), undefined);
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Bild nicht geladen: ${src}`));
    img.src = src;
  });

async function renderCertificate(name: string, exam: ExamRecord, badges: Badge[]): Promise<string> {
  const [bg, ...rest] = await Promise.all([
    loadImage(asset('certificate.webp')),
    loadImage(asset('chip-red.webp')),
    loadImage(asset('chip-blue.webp')),
    loadImage(asset('chip-black.webp')),
    ...badges.map((b) => loadImage(asset(b.image))),
  ]);
  const chips = rest.slice(0, 3);
  const badgeImgs = rest.slice(3);
  const W = bg.naturalWidth;
  const H = bg.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bg, 0, 0, W, H);

  const green = '#1d4d2f';
  const gold = '#9a7a22';
  const center = (text: string, y: number, font: string, color = green) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, W / 2, y, W * 0.7);
  };

  center('DER POKERSCHEIN', H * 0.17, `700 ${Math.round(W * 0.075)}px Georgia, 'Times New Roman', serif`);
  center('Theorieprüfung No-Limit Texas Hold’em', H * 0.215, `italic ${Math.round(W * 0.03)}px Georgia, serif`, gold);
  // Zierlinie
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W * 0.3, H * 0.24);
  ctx.lineTo(W * 0.7, H * 0.24);
  ctx.stroke();

  center('Hiermit wird bescheinigt, dass', H * 0.32, `${Math.round(W * 0.03)}px Georgia, serif`, '#333');
  center(name.trim() || 'Namenlose Spielerin / namenloser Spieler', H * 0.395, `italic 700 ${Math.round(W * 0.06)}px Georgia, serif`);
  ctx.beginPath();
  ctx.moveTo(W * 0.22, H * 0.41);
  ctx.lineTo(W * 0.78, H * 0.41);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  center('die theoretische Prüfung für den Pokerabend', H * 0.46, `${Math.round(W * 0.03)}px Georgia, serif`, '#333');
  center('erfolgreich bestanden hat.', H * 0.495, `${Math.round(W * 0.03)}px Georgia, serif`, '#333');

  const date = new Date(exam.date).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  center(
    `Fehlerpunkte: ${exam.errorPoints} von höchstens ${MAX_ERROR_POINTS}   ·   Showdown-Fehler: ${exam.showdownErrors}`,
    H * 0.565,
    `600 ${Math.round(W * 0.026)}px Georgia, serif`,
  );
  center(`Geprüft am ${date}`, H * 0.6, `${Math.round(W * 0.026)}px Georgia, serif`, '#333');

  // Abzeichen
  if (badgeImgs.length > 0) {
    center('Abzeichen', H * 0.66, `700 ${Math.round(W * 0.024)}px Georgia, serif`, gold);
    const size = W * 0.12;
    const gap = W * 0.03;
    const total = badgeImgs.length * size + (badgeImgs.length - 1) * gap;
    badgeImgs.forEach((img, i) => {
      const x = (W - total) / 2 + i * (size + gap);
      ctx.drawImage(img, x, H * 0.675, size, size);
      ctx.font = `${Math.round(W * 0.019)}px Georgia, serif`;
      ctx.fillStyle = green;
      ctx.textAlign = 'center';
      ctx.fillText(badges[i].title, x + size / 2, H * 0.675 + size + W * 0.025, size + gap);
    });
  }

  // Unterschrift
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W * 0.58, H * 0.86);
  ctx.lineTo(W * 0.82, H * 0.86);
  ctx.stroke();
  ctx.font = `italic ${Math.round(W * 0.022)}px Georgia, serif`;
  ctx.fillStyle = '#333';
  ctx.textAlign = 'center';
  ctx.fillText('Der Fahrlehrer-Croupier', W * 0.7, H * 0.885);

  // Chips als Siegel unten links
  const c = W * 0.09;
  ctx.drawImage(chips[0], W * 0.17, H * 0.82, c, c);
  ctx.drawImage(chips[1], W * 0.17 + c * 0.55, H * 0.82 + c * 0.2, c, c);
  ctx.drawImage(chips[2], W * 0.17 + c * 0.25, H * 0.82 + c * 0.55, c, c);

  return canvas.toDataURL('image/png');
}

export function CertificateScreen() {
  const { progress } = useProgress();
  const exam = useMemo(() => bestPassedExam(progress.exams), [progress.exams]);
  const badges = useMemo(() => computeBadges(progress, ALL_QUESTIONS).filter((b) => b.earned), [progress]);
  const [name, setName] = useState(loadName);
  const [png, setPng] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!exam) return;
    let cancelled = false;
    const t = setTimeout(() => {
      renderCertificate(name, exam, badges)
        .then((url) => !cancelled && (setPng(url), setError(null)))
        .catch((e: Error) => !cancelled && setError(e.message));
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [name, exam, badges]);

  const back = (
    <button type="button" className="link-btn" onClick={() => navigate('/')}>
      ← Start
    </button>
  );

  if (!exam) {
    return (
      <div className="page">
        <header className="page-header">
          {back}
          <h1>Urkunde</h1>
        </header>
        <section className="sheet">
          <Mascot mood="neutral">Die Urkunde gibt’s nach der ersten bestandenen Prüfung. Höchstens 10 Fehlerpunkte und kein zweiter Showdown-Fehler – das schaffst du!</Mascot>
          <div className="exam-actions">
            <button type="button" className="btn primary" onClick={() => navigate('/pruefung')}>
              Zur Prüfung
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header no-print">
        {back}
        <h1>Deine Urkunde</h1>
        <p className="subtitle">Beste bestandene Prüfung · zum Drucken oder für den Gruppenchat</p>
      </header>
      <section className="sheet certificate-controls no-print">
        <label className="name-field">
          Name auf der Urkunde
          <input
            type="text"
            value={name}
            maxLength={40}
            placeholder="Dein Name"
            onChange={(e) => {
              setName(e.target.value);
              saveName(e.target.value);
            }}
          />
        </label>
        <div className="exam-actions">
          <a className={`btn primary ${png ? '' : 'disabled'}`} href={png ?? undefined} download="Pokerschein.png">
            Als PNG speichern
          </a>
          <button type="button" className="btn" disabled={!png} onClick={() => window.print()}>
            Drucken
          </button>
        </div>
        <p className="hint-light">Der Name bleibt nur in diesem Browser gespeichert.</p>
        {error && <p className="error">{error}</p>}
      </section>
      <div className="certificate-preview">
        {png ? <img src={png} alt={`Pokerschein-Urkunde für ${name || 'dich'}`} /> : <p className="hint-light">Urkunde wird erstellt …</p>}
      </div>
    </div>
  );
}
