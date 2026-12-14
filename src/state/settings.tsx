import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import type { IndexStyle } from '../components/PlayingCard';

/** Anzeige-Einstellungen, in localStorage gespeichert (mit try/catch, Konzept 7.1). */
export interface Settings {
  fourColor: boolean;
  indexStyle: IndexStyle;
  animations: boolean;
}

const DEFAULTS: Settings = { fourColor: false, indexStyle: 'international', animations: true };
const KEY = 'pokerschein.settings.v1';

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    /* localStorage nicht verfügbar oder kaputt → Standardwerte */
  }
  return DEFAULTS;
}

interface Ctx extends Settings {
  update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<Ctx>({ ...DEFAULTS, update: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* ignorieren */
    }
  }, [settings]);
  return (
    <SettingsContext.Provider value={{ ...settings, update: (p) => setSettings((s) => ({ ...s, ...p })) }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): Ctx {
  return useContext(SettingsContext);
}
