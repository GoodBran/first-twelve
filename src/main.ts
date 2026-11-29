import './styles/app.css';
import './styles/openingStudy.css';
import './styles/workspace.css';
import './styles/tournament.css';
import { Application } from '@hotwired/stimulus';

// Rails Blocks Pro & Free Stimulus controllers
import ClipboardController from './controllers/rb/clipboard_controller.js';
import SoundController from './controllers/rb/sound_controller.js';
import PlayOnController from './controllers/play_on_controller.ts';
import GamePracticeController from './controllers/game_practice_controller.ts';
import TabsController from './controllers/rb/tabs_controller.js';
import ToastController from './controllers/rb/toast_controller.js';
import TooltipController from './controllers/rb/tooltip_controller.js';
import TreeViewController from './controllers/rb/tree_view_controller.js';

// App Stimulus controllers
import AnalysisController from './controllers/analysis_controller.ts';
import BoardInspectorController from './controllers/board_inspector_controller.ts';
import CompactDisclosureController from './controllers/compact_disclosure_controller.ts';
import DashboardController from './controllers/dashboard_controller.ts';
import OpeningPracticeController from './controllers/opening_practice_controller.ts';
import ImportController from './controllers/import_controller.ts';
import NavigationController from './controllers/navigation_controller.ts';
import ThemeController from './controllers/theme_controller.ts';
import TrainingController from './controllers/training_controller.ts';
import { store, type ToastDetail } from './state/store.ts';
import { startRouter } from './ui/router.ts';

startRouter();
const app = Application.start();

// Register Rails Blocks UI controllers
app.register('sound', SoundController);
app.register('play-on', PlayOnController);
app.register('game-practice', GamePracticeController);
app.register('training', TrainingController);
app.register('tabs', TabsController);
app.register('tree-view', TreeViewController);
app.register('clipboard', ClipboardController);
app.register('toast', ToastController);
app.register('tooltip', TooltipController);

// Register chess study controllers
app.register('opening-practice', OpeningPracticeController);
app.register('navigation', NavigationController);
app.register('theme', ThemeController);
app.register('import', ImportController);
app.register('analysis', AnalysisController);
app.register('compact-disclosure', CompactDisclosureController);
app.register('dashboard', DashboardController);
app.register('board-inspector', BoardInspectorController);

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
