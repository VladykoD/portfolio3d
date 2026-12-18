import { Color } from 'three';
import GUI from 'lil-gui';
import { SmokeTune } from './smokeConfig';

export interface FogTarget {
  color: Color;
  near: number;
  far: number;
}

export function mountSmokeDebug(
  gui: GUI,
  tune: SmokeTune,
  fog: FogTarget,
  onApply: () => void,
): void {
  const folder = gui.addFolder('дым');
  const fogColor = { color: `#${fog.color.getHexString()}` };

  folder.add(tune, 'x', -40, 40, 0.1).onChange(onApply);
  folder.add(tune, 'y', -8, 12, 0.1).onChange(onApply);
  folder.add(tune, 'z', -80, 0, 0.1).onChange(onApply);
  folder.add(tune, 'width', 10, 220, 1).name('ширина').onChange(onApply);
  folder.add(tune, 'height', 0.4, 24, 0.1).name('высота').onChange(onApply);
  folder.addColor(tune, 'deep').name('низ').onChange(onApply);
  folder.addColor(tune, 'sky').name('верх').onChange(onApply);
  folder.add(tune, 'density', 0, 1, 0.01).name('плотность').onChange(onApply);
  folder.add(tune, 'wisp', 0, 1, 0.01).name('клубы').onChange(onApply);
  folder.add(tune, 'fade', 0.15, 1, 0.01).name('высота края').onChange(onApply);
  folder.add(tune, 'speed', 0, 0.3, 0.005).name('скорость').onChange(onApply);
  folder.add(tune, 'scale', 0.5, 12, 0.1).name('масштаб шума').onChange(onApply);
  folder
    .addColor(fogColor, 'color')
    .name('туман')
    .onChange((value: string) => fog.color.set(value));
  folder.add(fog, 'near', 0, 80, 0.1).name('near');
  folder.add(fog, 'far', 1, 160, 0.1).name('far');
}
