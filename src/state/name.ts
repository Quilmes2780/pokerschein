/** Name für die Urkunde – nur im eigenen Browser gespeichert (localStorage, mit try/catch). */
const NAME_KEY = 'pokerschein.name.v1';

export function loadName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveName(name: string): void {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    /* Speichern nicht möglich – Name gilt nur für diese Sitzung */
  }
}
