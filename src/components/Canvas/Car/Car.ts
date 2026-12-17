import { BufferGeometry, Group, Light, Material, Mesh, Scene, Texture } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import GUI from 'lil-gui';
import gsap from 'gsap';
import {
  carPosition,
  carRotation,
  HandlePositionType,
  HandleRotationType,
  policePosition,
  policeRotation,
} from '../../../assets/helpers/positions';
import { bindCar, CarChase } from './chase';

const textureKeys = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'alphaMap',
  'lightMap',
  'bumpMap',
  'displacementMap',
] as const;

export class Car {
  private models: { [key: string]: Group | null } = {
    car: null,
    police: null,
  };

  private loader = new GLTFLoader();

  private isLoaded: { [key: string]: boolean } = {
    car: false,
    police: false,
  };

  private policeClones: Group[] = [];

  private chases: CarChase[] = [];

  private chaseGui: GUI | null = null;

  private disposed = false;

  public load(): Promise<void> {
    return Promise.all([
      // Ширина GLB 2.46. Масштаб 0.4375 = 0.35 × 1.25.
      this.loadModel('car', '/models/Vector.glb', {
        position: { x: carPosition[0][0], y: carPosition[0][1], z: carPosition[0][2] },
        rotation: { x: 0, y: carRotation[0][0], z: 0 },
        scale: { x: 0.4375, y: 0.4375, z: 0.4375 },
      }),
      this.loadModel('police', '/models/Precinct.glb', {
        position: { x: policePosition[0][0], y: policePosition[0][1], z: policePosition[0][2] },
        rotation: { x: 0, y: policeRotation[0][0], z: 0 },
        scale: { x: 0.4375, y: 0.4375, z: 0.4375 },
      }),
    ]).then(() => undefined);
  }

  public addPoliceClones(
    count: number,
    positions: { x: number; y: number; z: number }[],
    rotations: number[],
    scene: Scene,
  ) {
    if (!this.models.police || !this.isLoaded.police || this.disposed) return;

    for (let i = 0; i < count; i++) {
      const clone = this.models.police.clone(true);
      clone.position.set(positions[i].x, positions[i].y, positions[i].z);
      clone.rotation.set(0, rotations[i], 0);
      clone.visible = false;
      // shortcut: клоны не светят лучами, горят только линзы общего материала. Включи Light.visible, если лучи нужны.
      clone.traverse((node) => {
        if (node instanceof Light) node.visible = false;
      });
      scene.add(clone);
      this.policeClones.push(clone);
    }
  }

  public showClones() {
    this.policeClones.forEach((clone) => {
      clone.visible = true;
    });
  }

  public hideClones() {
    this.policeClones.forEach((clone) => {
      clone.visible = false;
    });
  }

  private loadModel(
    modelType: string,
    path: string,
    config: {
      position: { x: number; y: number; z: number };
      rotation: { x: number; y: number; z: number };
      scale: { x: number; y: number; z: number };
    },
  ): Promise<void> {
    return new Promise((resolve) => {
      this.loader.load(
        path,
        (gltf) => {
          if (this.disposed) {
            this.release([gltf.scene]);
            resolve();
            return;
          }

          const rig = new Group();
          gltf.scene.scale.set(config.scale.x, config.scale.y, config.scale.z);
          // Ноль GLB — земля. Старая машина имела ноль в кузове, низ был на 0.31 ниже точки анимации.
          gltf.scene.position.y = -0.31;
          // Обе модели смотрят в −Z, старые углы ждут нос в другую сторону. Полиции ещё четверть оборота: её углы были под ось X.
          gltf.scene.rotation.y = Math.PI + (modelType === 'police' ? Math.PI / 2 : 0);
          rig.add(gltf.scene);
          rig.position.set(config.position.x, config.position.y, config.position.z);
          rig.rotation.set(config.rotation.x, config.rotation.y, config.rotation.z);
          this.models[modelType] = rig;
          this.chases.push(bindCar(rig));
          this.isLoaded[modelType] = true;
          resolve();
        },
        undefined,
        (error) => {
          console.error(`Error loading ${modelType} model:`, error);
          resolve();
        },
      );
    });
  }

  public getMesh(modelType: string = 'car'): Group | null {
    return this.models[modelType];
  }

  public mountDebug() {
    if (process.env.NODE_ENV === 'production' || this.chaseGui || this.disposed) return;

    const gui = new GUI({ title: 'chase', closeFolders: true });
    gui.domElement.style.left = '0';
    gui.domElement.style.right = 'auto';

    const vector = this.chases.filter((chase) => chase.root.name === 'Vector');
    const precinct = this.chases.filter((chase) => chase.root.name === 'Precinct');

    if (vector.length) {
      const state = { on: true, candela: 22 };
      const folder = gui.addFolder('Vector');
      const apply = () => vector.forEach((chase) => chase.headlights(state.on, state.candela));
      folder.add(state, 'on').name('headlights').onChange(apply);
      folder.add(state, 'candela', 0, 3000, 1).onChange(apply);
    }

    if (precinct.length) {
      const state = { on: true, candela: 22, red: 1, blue: 1, flash: 1.2, marquee: 0 };
      const folder = gui.addFolder('Precinct');
      const apply = () => {
        precinct.forEach((chase) => {
          chase.headlights(state.on, state.candela);
          chase.siren(state.red, state.blue, state.flash);
          chase.scroll(state.marquee);
        });
      };
      folder.add(state, 'on').name('headlights').onChange(apply);
      folder.add(state, 'candela', 0, 3000, 1).onChange(apply);
      folder.add(state, 'red', 0, 1, 0.01).onChange(apply);
      folder.add(state, 'blue', 0, 1, 0.01).onChange(apply);
      folder.add(state, 'flash', 0, 400, 0.1).name('siren candela').onChange(apply);
      folder.add(state, 'marquee', 0, 3, 0.01).name('marquee s').onChange(apply);
    }

    gui.close();
    this.chaseGui = gui;
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;

    this.chaseGui?.destroy();
    this.chaseGui = null;
    this.chases = [];

    const roots = [this.models.car, this.models.police, ...this.policeClones].filter(
      (root): root is Group => root !== null,
    );
    this.release(roots);
    this.models.car = null;
    this.models.police = null;
    this.policeClones = [];
  }

  private release(roots: Group[]) {
    const geometries = new Set<BufferGeometry>();
    const materials = new Set<Material>();
    const textures = new Set<Texture>();

    roots.forEach((root) => {
      gsap.killTweensOf(root.position);
      gsap.killTweensOf(root.rotation);
      root.traverse((child) => {
        if (child instanceof Light) child.dispose();
        if (!(child instanceof Mesh)) return;

        geometries.add(child.geometry);
        const list = Array.isArray(child.material) ? child.material : [child.material];
        list.forEach((material) => {
          materials.add(material);
          const record = material as Material & Record<string, unknown>;
          textureKeys.forEach((key) => {
            const value = record[key];
            if (value instanceof Texture) textures.add(value);
          });
        });
      });
    });

    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
  }

  public moveTo(slideIndex: number, multiplier: number) {
    this.moveModel('car', slideIndex, carPosition, carRotation, multiplier);
    this.moveModel('police', slideIndex, policePosition, policeRotation, multiplier);
  }

  private moveModel(
    modelType: string,
    slideIndex: number,
    positionArray: HandlePositionType[],
    rotationArray: HandleRotationType[],
    multiplier: number,
  ) {
    const model = this.models[modelType];
    if (!model || !this.isLoaded[modelType] || slideIndex < 0 || slideIndex >= positionArray.length) {
      return;
    }

    gsap.killTweensOf(model.position);
    gsap.to(model.position, {
      x: positionArray[slideIndex][0],
      y: positionArray[slideIndex][1],
      z: positionArray[slideIndex][2],
      duration: positionArray[slideIndex][3] * multiplier,
      delay: positionArray[slideIndex][4] * multiplier,
      ease: 'linear',
    });

    gsap.killTweensOf(model.rotation);
    gsap.to(model.rotation, {
      y: rotationArray[slideIndex][0],
      duration: rotationArray[slideIndex][1] * multiplier,
      delay: rotationArray[slideIndex][2] * multiplier,
      ease: rotationArray[slideIndex][3],
    });
  }
}
