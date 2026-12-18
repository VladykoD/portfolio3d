import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Light,
  PerspectiveCamera,
  Scene,
  SpotLight,
} from 'three';
import GUI from 'lil-gui';
import gsap from 'gsap';
import type { CarChase } from './Car/chase';
import { type ChaseDebugState, mountCarChaseDebug } from './Car/debugGui';

const POSITION_STEP = 0.01;
const ROTATION_STEP = 0.01;
/** Индексы слайдов 0..5 (0 — стартовый кадр, комментарии в positions.ts). */
const DEBUG_SLIDES = [0, 1, 2, 3, 4, 5] as const;
const CLONE_COUNT = 3;

export interface SceneDebugTargets {
  camera: PerspectiveCamera;
  getSlideIndex: () => number;
  goToSlide: (slideIndex: number) => void;
  getVector: () => Group | null;
  getPrecinct: () => Group | null;
  getClones: () => readonly Group[];
  getDrones: () => readonly {
    label: string;
    slides: readonly { x: number; y: number; z: number }[];
  }[];
}

interface DebugCar {
  label: string;
  getRoot: () => Group | null;
}

function addCarFolder(parent: GUI, car: DebugCar, closed: boolean): void {
  const folder = parent.addFolder(car.label);
  if (closed) folder.close();

  const stopPosition = () => {
    const root = car.getRoot();
    if (root) gsap.killTweensOf(root.position);
  };
  const stopRotation = () => {
    const root = car.getRoot();
    if (root) gsap.killTweensOf(root.rotation);
  };

  // Прокси читает и пишет текущий root, поэтому контролы работают и для клонов.
  const proxy = {
    get x() {
      return car.getRoot()?.position.x ?? 0;
    },
    set x(value: number) {
      const root = car.getRoot();
      if (root) root.position.x = value;
    },
    get y() {
      return car.getRoot()?.position.y ?? 0;
    },
    set y(value: number) {
      const root = car.getRoot();
      if (root) root.position.y = value;
    },
    get z() {
      return car.getRoot()?.position.z ?? 0;
    },
    set z(value: number) {
      const root = car.getRoot();
      if (root) root.position.z = value;
    },
    get rotationY() {
      return car.getRoot()?.rotation.y ?? 0;
    },
    set rotationY(value: number) {
      const root = car.getRoot();
      if (root) root.rotation.y = value;
    },
  };

  folder.add(proxy, 'x', -30, 30, POSITION_STEP).listen().onChange(stopPosition);
  folder.add(proxy, 'y', -5, 5, POSITION_STEP).listen().onChange(stopPosition);
  folder.add(proxy, 'z', -20, 100, POSITION_STEP).listen().onChange(stopPosition);
  folder
    .add(proxy, 'rotationY', -Math.PI * 2, Math.PI * 2, ROTATION_STEP)
    .listen()
    .onChange(stopRotation);
}

function addCameraFolder(parent: GUI, camera: PerspectiveCamera): void {
  const folder = parent.addFolder('Камера');
  const stopPosition = () => gsap.killTweensOf(camera.position);
  const stopRotation = () => gsap.killTweensOf(camera.rotation);

  folder.add(camera.position, 'x', -30, 30, POSITION_STEP).listen().onChange(stopPosition);
  folder.add(camera.position, 'y', -5, 10, POSITION_STEP).listen().onChange(stopPosition);
  folder.add(camera.position, 'z', -20, 120, POSITION_STEP).listen().onChange(stopPosition);
  folder
    .add(camera.rotation, 'x', -Math.PI, 10, ROTATION_STEP)
    .name('rotX')
    .listen()
    .onChange(stopRotation);
  folder
    .add(camera.rotation, 'y', -Math.PI, 10, ROTATION_STEP)
    .name('rotY')
    .listen()
    .onChange(stopRotation);
  folder
    .add(camera.rotation, 'z', -Math.PI, 10, ROTATION_STEP)
    .name('rotZ')
    .listen()
    .onChange(stopRotation);
  folder
    .add(camera, 'fov', 10, 120, 0.5)
    .listen()
    .onChange(() => camera.updateProjectionMatrix());
}

export function mountSceneDebug(targets: SceneDebugTargets): GUI | null {
  if (process.env.NODE_ENV === 'production') return null;

  const gui = new GUI({ title: 'сцены', closeFolders: true });

  const slides = gui.addFolder('слайды');
  const slideActions: Record<string, () => void> = {};
  DEBUG_SLIDES.forEach((slideIndex) => {
    const key = 'slide' + slideIndex;
    slideActions[key] = () => {
      targets.goToSlide(slideIndex);
      gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
    };
    slides.add(slideActions, key).name(String(slideIndex));
  });
  const activeSlide = {
    get value() {
      return targets.getSlideIndex();
    },
  };
  slides.add(activeSlide, 'value').name('активный индекс').listen().disable();

  addCameraFolder(gui, targets.camera);

  const cars = gui.addFolder('Машины');
  addCarFolder(cars, { label: 'Main Car', getRoot: targets.getVector }, false);
  addCarFolder(cars, { label: 'Precinct', getRoot: targets.getPrecinct }, false);
  for (let i = 0; i < CLONE_COUNT; i++) {
    addCarFolder(
      cars,
      { label: 'Clone ' + (i + 1), getRoot: () => targets.getClones()[i] ?? null },
      true,
    );
  }

  return gui;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

function showCopyBox(text: string): void {
  document.getElementById('light-copy')?.remove();
  const area = document.createElement('textarea');
  area.id = 'light-copy';
  area.value = text;
  area.readOnly = true;
  area.style.position = 'fixed';
  area.style.zIndex = '20';
  area.style.top = '8px';
  area.style.left = '8px';
  area.style.width = '360px';
  area.style.height = '240px';
  document.body.appendChild(area);
  area.focus();
  area.select();
}

function copyText(text: string): Promise<'copied' | 'selected'> {
  const write = navigator.clipboard?.writeText?.bind(navigator.clipboard);
  if (!write) {
    showCopyBox(text);
    return Promise.resolve('selected');
  }
  return write(text).then(
    () => {
      document.getElementById('light-copy')?.remove();
      return 'copied';
    },
    () => {
      showCopyBox(text);
      return 'selected';
    },
  );
}

function hexColor(color: Color): string {
  return '0x' + color.getHexString();
}

function lightSnapshot(light: Light, title: string): Record<string, unknown> {
  const snapshot: Record<string, unknown> = {
    name: light.name,
    visible: light.visible,
    intensity: round2(light.intensity),
  };
  if (title !== light.name) snapshot.title = title;

  if (light instanceof HemisphereLight) {
    snapshot.skyColor = hexColor(light.color);
    snapshot.groundColor = hexColor(light.groundColor);
    return snapshot;
  }

  snapshot.color = hexColor(light.color);
  if (!(light instanceof AmbientLight)) {
    snapshot.position = [
      round2(light.position.x),
      round2(light.position.y),
      round2(light.position.z),
    ];
  }
  if (light instanceof SpotLight) {
    snapshot.distance = round2(light.distance);
    snapshot.angle = round2(light.angle);
    snapshot.penumbra = round2(light.penumbra);
    snapshot.decay = round2(light.decay);
  }
  return snapshot;
}

function isDroneSpot(light: Light): boolean {
  return light instanceof SpotLight && light.name.startsWith('drone');
}

interface ListedLight {
  light: Light;
  title: string;
}

function lightsText(lights: readonly ListedLight[], chase: ChaseDebugState): string {
  const pick = (match: (light: Light) => boolean) => lights.filter((item) => match(item.light));
  const hemisphere = pick((light) => light instanceof HemisphereLight);
  const ambient = pick((light) => light instanceof AmbientLight);
  const main = pick((light) => light instanceof DirectionalLight);
  const drones = pick(isDroneSpot);
  const gltf = pick(
    (light) =>
      !(light instanceof HemisphereLight) &&
      !(light instanceof AmbientLight) &&
      !(light instanceof DirectionalLight) &&
      !isDroneSpot(light),
  );
  const shot = (item: ListedLight) => lightSnapshot(item.light, item.title);
  const oneOrList = (items: ListedLight[]) =>
    items.length === 1 ? shot(items[0]) : items.map(shot);

  const payload: Record<string, unknown> = {};
  if (hemisphere.length) payload.HEMISPHERE_LIGHT = oneOrList(hemisphere);
  if (ambient.length) payload.AMBIENT_LIGHT = oneOrList(ambient);
  if (main.length) payload.MAIN_LIGHTS = main.map(shot);
  if (drones.length) payload.DRONE_SPOTLIGHT = drones.map(shot);
  if (gltf.length) payload.GLTF_LIGHTS = gltf.map(shot);
  if (chase.vector || chase.precinct) {
    payload.chase = {
      ...(chase.vector ? { vector: { ...chase.vector } } : {}),
      ...(chase.precinct ? { precinct: { ...chase.precinct } } : {}),
    };
  }
  return JSON.stringify(payload, null, 2);
}

export function mountLightDebug(
  gui: GUI | null,
  scene: Scene,
  chases: readonly CarChase[],
): void {
  if (!gui) return;

  const root = gui.addFolder('свет');
  root.close();
  const lights: ListedLight[] = [];
  const chase: ChaseDebugState = { vector: null, precinct: null };
  const used = new Set<string>();
  const copy = {
    run() {
      void copyText(lightsText(lights, chase)).then((result) => {
        control.name(result === 'copied' ? 'скопировано' : 'выделено');
      });
    },
  };
  const control = root.add(copy, 'run').name('скопировать');
  const reset = {
    run() {
      root.reset();
    },
  };
  root.add(reset, 'run').name('сбросить');

  scene.traverse((node) => {
    if (!(node instanceof Light) || !node.visible) return;

    let title = (node.name || node.type).replace(/Vector/g, 'Main Car');
    if (used.has(title)) {
      let index = 2;
      while (used.has(title + ' ' + index)) index += 1;
      title = title + ' ' + index;
    }
    used.add(title);
    lights.push({ light: node, title });

    const folder = root.addFolder(title);
    const maxIntensity =
      node.name === 'cool fill' ? 200 : node.name === 'ambient' ? 100 : Math.max(node.intensity * 4, 8);
    folder.add(node, 'visible');
    folder.addColor(node, 'color');
    folder.add(node, 'intensity', 0, maxIntensity, 0.1);
    folder.add(node.position, 'x', -40, 40, 0.1);
    folder.add(node.position, 'y', -40, 40, 0.1);
    folder.add(node.position, 'z', -40, 40, 0.1);
  });

  const mounted = mountCarChaseDebug(root, chases);
  chase.vector = mounted.vector;
  chase.precinct = mounted.precinct;
}
