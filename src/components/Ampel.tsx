import type { Ampel, AmpelCounts } from '../state/progress';

const LABEL: Record<Ampel, string> = { grau: 'neu', rot: 'falsch', gelb: '1× richtig', gruen: 'sicher (2× richtig)' };

/** Kleiner Punkt für den Lernstand einer Frage. */
export function AmpelDot({ ampel }: { ampel: Ampel }) {
  return <span className={`ampel-dot ampel-${ampel}`} title={LABEL[ampel]} aria-label={`Lernstand: ${LABEL[ampel]}`} />;
}

/** Ampelleiste: Anteile grau/rot/gelb/grün plus Prozent „sicher". */
export function AmpelBar({ counts, compact = false }: { counts: AmpelCounts; compact?: boolean }) {
  const pct = (n: number) => (counts.total ? (n / counts.total) * 100 : 0);
  const greenPct = Math.round(pct(counts.gruen));
  const order: Ampel[] = ['gruen', 'gelb', 'rot', 'grau'];
  const text = `${counts.gruen} sicher, ${counts.gelb} gelb, ${counts.rot} rot, ${counts.grau} neu`;
  return (
    <div className={`ampel-bar ${compact ? 'compact' : ''}`} role="img" aria-label={`Lernstand: ${text}`}>
      <div className="ampel-track">
        {order.map((a) =>
          counts[a] > 0 ? <span key={a} className={`ampel-seg ampel-${a}`} style={{ width: `${pct(counts[a])}%` }} /> : null,
        )}
      </div>
      <span className="ampel-pct" title="Anteil sicher beherrschter Fragen (grün)">
        {greenPct} %{compact ? '' : ' sicher'}
      </span>
      {!compact && <span className="ampel-legend">{text}</span>}
    </div>
  );
}
