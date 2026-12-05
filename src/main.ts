import './styles/app.css';
import './styles/openingStudy.css';
import './styles/workspace.css';
import './styles/tournament.css';
import './styles/repertoire.css';
import { Application } from '@hotwired/stimulus';

// Rails Blocks Pro & Free Stimulus controllers
import SoundController from './controllers/rb/sound_controller.js';
import PlayOnController from './controllers/play_on_controller.ts';
import TabsController from './controllers/rb/tabs_controller.js';
import ToastController from './controllers/rb/toast_controller.js';

// App Stimulus controllers
import AnalysisController from './controllers/analysis_controller.ts';
import DashboardController from './controllers/dashboard_controller.ts';
import OpeningPracticeController from './controllers/opening_practice_controller.ts';
import ImportController from './controllers/import_controller.ts';
import NavigationController from './controllers/navigation_controller.ts';
import RepertoireController from './controllers/repertoire_controller.ts';
import ThemeController from './controllers/theme_controller.ts';
import { store, type ToastDetail } from './state/store.ts';
import { startRouter } from './ui/router.ts';

startRouter();
const app = Application.start();

// Register Rails Blocks UI controllers
app.register('sound', SoundController);
app.register('play-on', PlayOnController);
app.register('tabs', TabsController);
app.register('toast', ToastController);

// Register chess study controllers
app.register('opening-practice', OpeningPracticeController);
app.register('navigation', NavigationController);
app.register('repertoire', RepertoireController);
app.register('theme', ThemeController);
app.register('import', ImportController);
app.register('analysis', AnalysisController);
app.register('dashboard', DashboardController);

// Bridge central store notifications to Rails Blocks Toast controller
store.addEventListener('toast:notify', (event: Event) => {
  const detail = (event as CustomEvent<ToastDetail>).detail;
  if (!detail) return;
  window.dispatchEvent(
    new CustomEvent('toast-show', {
      detail: {
        type: detail.type === 'info' ? 'default' : detail.type,
        message: detail.title,
        description: detail.message ?? '',
        position: 'bottom-right',
      },
    }),
  );
});

void store.restoreLibrary();
