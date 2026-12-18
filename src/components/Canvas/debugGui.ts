import { Fog, Light, Scene } from 'three';
import GUI from 'lil-gui';
import { CitySmoke } from '@/components/Canvas/City/CitySmoke';

export function mountHorizonDebug(scene: Scene, citySmoke: CitySmoke | null): GUI | null {
  if (process.env.NODE_ENV === 'production') return null;

  const gui = new GUI({ title: 'горизонт', closeFolders: true });
  const state = { preview: false };
  gui.add(state, 'preview').name('превью слайда 5').onChange((on: boolean) => {
    citySmoke?.setPreview(on);
  });
  if (scene.fog instanceof Fog) {
    citySmoke?.mountDebug(gui, scene.fog);
  }
  gui.close();
  return gui;
}

export function mountLightDebug(gui: GUI | null, scene: Scene): void {
  if (!gui) return;

  const root = gui.addFolder('свет');
  const used = new Set<string>();

  scene.traverse((node) => {
    if (!(node instanceof Light) || !node.visible) return;

    let title = node.name || node.type;
    if (used.has(title)) {
      let index = 2;
      while (used.has(`${title} ${index}`)) index += 1;
      title = `${title} ${index}`;
    }
    used.add(title);

    const folder = root.addFolder(title);
    const maxIntensity = Math.max(node.intensity * 4, 8);
    folder.add(node, 'visible');
    folder.addColor(node, 'color');
    folder.add(node, 'intensity', 0, maxIntensity, 0.1);
    folder.add(node.position, 'x', -40, 40, 0.1);
    folder.add(node.position, 'y', -40, 40, 0.1);
    folder.add(node.position, 'z', -40, 40, 0.1);
  });
}
