import GUI from 'lil-gui';
import { SkyBackdropTune } from './skyBackdropConfig';

export function mountSkyBackdropDebug(
  gui: GUI,
  tune: SkyBackdropTune,
  onApply: () => void,
): void {
  const folder = gui.addFolder('небо');

  folder.addColor(tune, 'top').name('верх').onChange(onApply);
  folder.addColor(tune, 'bottom').name('низ').onChange(onApply);
}
