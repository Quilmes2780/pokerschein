/**
 * Higgsfield-Stimmungsbilder (Konzept 6.2) unter public/assets – nur Atmosphäre, nie lesbare Karten oder Text.
 * BASE_URL ist „./", damit es auch im Unterordner von GitHub Pages funktioniert.
 */
export const asset = (file: string) => `${import.meta.env.BASE_URL}assets/${file}`;

export type MascotMood = 'neutral' | 'happy' | 'sad';
export const MASCOT: Record<MascotMood, string> = {
  neutral: asset('mascot-neutral.webp'),
  happy: asset('mascot-happy.webp'),
  sad: asset('mascot-sad.webp'),
};
