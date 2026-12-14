import { useRef, useState } from 'react';
import { useProgress } from '../state/ProgressContext';
import { type ProgressState, exportProgress, importProgress } from '../state/progress';
import { loadName, saveName } from '../state/name';

/**
 * Lernstand exportieren/importieren (Konzept Phase 6): JSON-Datei, z. B. um vom Laptop aufs Handy umzuziehen.
 * Import ersetzt den aktuellen Stand erst nach einer Rückfrage.
 */
export function ProgressTransfer() {
  const { progress, replace } = useProgress();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ state: ProgressState; name?: string } | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const doExport = () => {
    const json = exportProgress(progress, loadName() || undefined);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `pokerschein-lernstand-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage({ ok: true, text: 'Lernstand als Datei gespeichert.' });
  };

  const onFile = async (file: File | undefined) => {
    setPending(null);
    if (!file) return;
    if (file.size > 2_000_000) {
      setMessage({ ok: false, text: 'Die Datei ist zu groß für eine Lernstand-Datei.' });
      return;
    }
    const result = importProgress(await file.text());
    if (!result.ok) setMessage({ ok: false, text: result.error });
    else {
      setMessage(null);
      setPending({ state: result.state, name: result.name });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const confirm = () => {
    if (!pending) return;
    replace(pending.state);
    if (pending.name) saveName(pending.name);
    setPending(null);
    setMessage({ ok: true, text: 'Lernstand übernommen.' });
  };

  const summary = (s: ProgressState) => {
    const n = Object.keys(s.questions).length;
    const e = s.exams.length + s.finalTables.length;
    return `${n === 1 ? 'eine beantwortete Frage' : `${n} beantwortete Fragen`} und ${e === 1 ? 'eine Prüfung' : `${e} Prüfungen`}`;
  };

  return (
    <div className="transfer">
      <h3>Lernstand übertragen</h3>
      <p className="hint">Speichere deinen Lernstand als Datei und lade ihn auf einem anderen Gerät oder in einem anderen Browser wieder.</p>
      <div className="transfer-row">
        <button type="button" className="btn small" onClick={doExport}>
          Lernstand exportieren
        </button>
        <button type="button" className="btn small" onClick={() => fileRef.current?.click()}>
          Lernstand importieren …
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label="Lernstand-Datei auswählen"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </div>
      {pending && (
        <div className="transfer-confirm" role="alertdialog" aria-label="Import bestätigen">
          <span>
            Die Datei enthält {summary(pending.state)}
            {pending.name ? ` (Name: ${pending.name})` : ''}. Sie ersetzt deinen aktuellen Lernstand ({summary(progress)}).
          </span>
          <button type="button" className="btn small danger" onClick={confirm} autoFocus>
            Ja, ersetzen
          </button>
          <button type="button" className="btn small" onClick={() => setPending(null)}>
            Abbrechen
          </button>
        </div>
      )}
      {message && (
        <p className={`transfer-msg ${message.ok ? 'ok' : 'bad'}`} role="status">
          {message.text}
        </p>
      )}
    </div>
  );
}
