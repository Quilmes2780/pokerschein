import { useState } from 'react';
import { parseNumberInput } from '../exam/grading';

/** Ziffernfeld wie beim Führerschein: Eingabefeld plus Tasten 0–9, Komma und Löschen. Beim Fragenwechsel per key neu einhängen. */
export function NumberPad({
  value,
  onChange,
  unit,
  disabled,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  unit?: string;
  disabled?: boolean;
}) {
  const [text, setText] = useState(value === null ? '' : String(value).replace('.', ','));
  const set = (t: string) => {
    if (t.length > 9) return;
    setText(t);
    onChange(parseNumberInput(t));
  };

  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', ',', '0', '⌫'];
  return (
    <div className="number-pad">
      <label className="number-display">
        <span className="sr-only">Deine Antwort</span>
        <input
          inputMode="decimal"
          autoComplete="off"
          value={text}
          disabled={disabled}
          onChange={(e) => set(e.target.value.replace(/[^0-9.,]/g, ''))}
          autoFocus
        />
        {unit && <span className="number-unit">{unit}</span>}
      </label>
      <div className="number-keys" aria-label="Ziffernfeld">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            className="btn key"
            disabled={disabled}
            aria-label={k === '⌫' ? 'Löschen' : k}
            onClick={() => set(k === '⌫' ? text.slice(0, -1) : text + k)}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
