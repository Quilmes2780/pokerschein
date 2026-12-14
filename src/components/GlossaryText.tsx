import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { glossaryEntry, matchTerms } from '../data/glossary';

/**
 * Text mit Fachbegriff-Erläuterungen: Jeder Glossarbegriff (erstes Vorkommen je Text) wird unterstrichen
 * und zeigt beim Überfahren, Antippen oder per Tastatur-Fokus eine kurze deutsche Erklärung.
 * `exclude`: Glossar-IDs ohne Erläuterung (Begriffe, nach denen die Frage gerade fragt).
 */
export function GlossaryText({ text, exclude }: { text: string; exclude?: ReadonlySet<string> }) {
  const parts = useMemo(() => {
    const out: ReactNode[] = [];
    const seen = new Set<string>();
    let pos = 0;
    for (const m of matchTerms(text)) {
      if (seen.has(m.id) || exclude?.has(m.id)) continue;
      seen.add(m.id);
      if (m.start > pos) out.push(text.slice(pos, m.start));
      out.push(
        <Term key={m.start} id={m.id}>
          {text.slice(m.start, m.end)}
        </Term>,
      );
      pos = m.end;
    }
    if (pos < text.length) out.push(text.slice(pos));
    return out;
  }, [text, exclude]);
  return <>{parts}</>;
}

interface TipPos {
  left: number;
  top: number;
  width: number;
  above: boolean;
}

function Term({ id, children }: { id: string; children: ReactNode }) {
  const entry = glossaryEntry(id)!;
  const ref = useRef<HTMLSpanElement>(null);
  const tipId = useId();
  const [pos, setPos] = useState<TipPos | null>(null);

  const show = () => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.left + r.width / 2 - width / 2, window.innerWidth - width - 8));
    const above = r.bottom > window.innerHeight * 0.6;
    setPos({ left, width, above, top: above ? r.top - 6 : r.bottom + 6 });
  };
  const hide = () => setPos(null);

  // Beim Scrollen oder Größenändern schließen (die Erläuterung ist am Fenster ausgerichtet)
  useEffect(() => {
    if (!pos) return;
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [pos]);

  return (
    <span
      ref={ref}
      className="term"
      tabIndex={0}
      aria-describedby={pos ? tipId : undefined}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={(e) => {
        e.stopPropagation();
        show();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') hide();
      }}
    >
      {children}
      {pos &&
        createPortal(
          <span
            role="tooltip"
            id={tipId}
            className={`term-tip${pos.above ? ' above' : ''}`}
            style={{ left: pos.left, top: pos.top, width: pos.width }}
          >
            <strong>{entry.term}:</strong> {entry.text}
          </span>,
          document.body,
        )}
    </span>
  );
}
