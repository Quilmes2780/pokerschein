import { useRoute } from './router';
import { SettingsProvider } from './state/settings';
import { ProgressProvider } from './state/ProgressContext';
import { ChapterSelect, StartScreen } from './screens/StartScreen';
import { ErrorTraining, LearnMode } from './screens/LearnMode';
import { ExamScreen } from './screens/ExamScreen';
import { CardTestPage } from './screens/CardTestPage';
import { TrainingGround } from './screens/TrainingGround';
import { CertificateScreen } from './screens/Certificate';
import { FinalTableScreen } from './screens/FinalTableScreen';
import { BriefingScreen } from './screens/BriefingScreen';

export function App() {
  const route = useRoute();
  const key = route.join('/');
  let screen;
  if (route[0] === 'lernen' && route[1]) screen = <LearnMode key={key} chapter={Number(route[1])} />;
  else if (route[0] === 'lernen') screen = <ChapterSelect />;
  else if (route[0] === 'pruefung') screen = <ExamScreen key={key} />;
  else if (route[0] === 'fehlertraining') screen = <ErrorTraining key={key} />;
  else if (route[0] === 'trainingsplatz')
    screen = <TrainingGround key={key} generatorId={route[1]} level={route[2] ? Number(route[2]) : undefined} />;
  else if (route[0] === 'final-table') screen = <FinalTableScreen key={key} />;
  else if (route[0] === 'briefing') screen = <BriefingScreen />;
  else if (route[0] === 'urkunde') screen = <CertificateScreen />;
  else if (route[0] === 'kartentest') screen = <CardTestPage />;
  else screen = <StartScreen />;
  return (
    <SettingsProvider>
      <ProgressProvider>{screen}</ProgressProvider>
    </SettingsProvider>
  );
}
