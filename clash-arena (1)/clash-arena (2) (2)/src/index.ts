import * as xb from 'xrblocks';
import { GameManager } from './game/GameManager.ts';
import { UIManager } from './ui/UIManager.ts';

async function bootstrapClashArena(): Promise<void> {
  const game = new GameManager();
  const ui = new UIManager(game);

  const options = new xb.Options();
  options.formFactor = 'auto';

  xb.add(game);

  try {
    await xb.init(options);
  } catch (err) {
    console.error('XR Blocks initialization error:', err);
  }

  window.addEventListener('beforeunload', () => {
    ui.dispose();
    game.disposeAudio();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void bootstrapClashArena();
  });
} else {
  void bootstrapClashArena();
}
