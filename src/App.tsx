import { useRoute } from './router';
import { SettingsProvider } from './state/settings';
import { ChapterSelect, StartScreen } from './screens/StartScreen';
import { LearnMode } from './screens/LearnMode';
import { CardTestPage } from './screens/CardTestPage';

export function App() {
  const route = useRoute();
  let screen;
  if (route[0] === 'lernen' && route[1]) screen = <LearnMode key={route[1]} chapter={Number(route[1])} />;
  else if (route[0] === 'lernen') screen = <ChapterSelect />;
  else if (route[0] === 'kartentest') screen = <CardTestPage />;
  else screen = <StartScreen />;
  return <SettingsProvider>{screen}</SettingsProvider>;
}
