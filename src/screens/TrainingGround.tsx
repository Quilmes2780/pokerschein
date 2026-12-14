import { useCallback, useMemo, useState } from 'react';
import type { Question } from '../data/types';
import { createRng } from '../engine/cards';
import { shuffleAnswers } from '../exam/shuffle';
import { type Response, isCorrect } from '../exam/grading';
import { GENERATORS, findGenerator } from '../generators';
import { QuestionSheet, defaultResponse } from '../components/QuestionSheet';
import { navigate } from '../router';

/**
 * Trainingsplatz (Konzept 1.2 Nr. 4, Abschnitt 4): unendlich viele generierte Aufgaben.
 * Hier wird nur geübt, nichts gezählt – kein Einfluss auf Ampel und Prüfungsstatistik.
 */
export function TrainingGround({ generatorId, level }: { generatorId?: string; level?: number }) {
  const gen = generatorId ? findGenerator(generatorId) : undefined;
  if (!gen) return <TrainingMenu />;
  const lvl = gen.levels.some((l) => l.level === level) ? level! : gen.levels[0].level;
  return <TrainingSession key={`${gen.id}-${lvl}`} generatorId={gen.id} level={lvl} />;
}

function TrainingMenu() {
  return (
    <div className="page">
      <header className="page-header">
        <button type="button" className="link-btn" onClick={() => navigate('/')}>
          ← Start
        </button>
        <h1>Trainingsplatz</h1>
        <p className="subtitle">Unendlich viele Zufallsaufgaben · hier wird nur geübt, nichts gezählt</p>
      </header>
      <div className="sheet training-menu">
        {GENERATORS.map((g) => (
          <section key={g.id} className="training-item">
            <div>
              <h2>{g.title}</h2>
              <p>{g.description}</p>
            </div>
            <div className="training-levels">
              {g.levels.map((l) => (
                <button
                  key={l.level}
                  type="button"
                  className="btn"
                  onClick={() => navigate(`/trainingsplatz/${g.id}/${l.level}`)}
                  title={l.label}
                >
                  {g.levels.length > 1 ? `Stufe ${l.level}: ${l.label}` : 'Los'}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function TrainingSession({ generatorId, level }: { generatorId: string; level: number }) {
  const gen = findGenerator(generatorId)!;
  // Ein Zufallsgenerator pro Sitzung, damit Aufgaben sich nicht wiederholen
  const rng = useMemo(() => createRng(Date.now() >>> 0), []);
  const make = useCallback((): Question => shuffleAnswers(gen.generate(rng, level), rng), [gen, rng, level]);
  const [q, setQ] = useState<Question>(make);
  const [response, setResponse] = useState<Response | undefined>(undefined);
  const [submitted, setSubmitted] = useState(false);
  const [stats, setStats] = useState({ answered: 0, right: 0, streak: 0, best: 0 });

  const onSubmit = useCallback(() => {
    if (submitted) return;
    const r = response ?? defaultResponse(q);
    const ok = isCorrect(q, r);
    setResponse(r);
    setSubmitted(true);
    setStats((s) => {
      const streak = ok ? s.streak + 1 : 0;
      return { answered: s.answered + 1, right: s.right + (ok ? 1 : 0), streak, best: Math.max(s.best, streak) };
    });
  }, [submitted, response, q]);

  const onNext = useCallback(() => {
    setQ(make());
    setResponse(undefined);
    setSubmitted(false);
    window.scrollTo(0, 0);
  }, [make]);

  const levelInfo = gen.levels.find((l) => l.level === level)!;
  return (
    <div className="page">
      <header className="page-header row">
        <div>
          <button type="button" className="link-btn" onClick={() => navigate('/trainingsplatz')}>
            ← Trainingsplatz
          </button>
          <h1>{gen.title}</h1>
          <p className="subtitle">
            {gen.levels.length > 1 ? `Stufe ${level}: ${levelInfo.label} · ` : ''}
            {stats.answered} gelöst · {stats.right} richtig · Serie {stats.streak} (beste {stats.best})
          </p>
        </div>
        {gen.levels.length > 1 && (
          <div className="level-switch" role="group" aria-label="Schwierigkeitsstufe">
            {gen.levels.map((l) => (
              <button
                key={l.level}
                type="button"
                className={`btn ${l.level === level ? 'primary' : 'ghost'}`}
                aria-pressed={l.level === level}
                title={l.label}
                onClick={() => navigate(`/trainingsplatz/${gen.id}/${l.level}`)}
              >
                Stufe {l.level}
              </button>
            ))}
          </div>
        )}
      </header>
      <QuestionSheet
        key={q.id}
        question={q}
        position="Zufallsaufgabe"
        response={response}
        onResponse={setResponse}
        submitted={submitted}
        onSubmit={onSubmit}
        onNext={onNext}
      />
    </div>
  );
}
