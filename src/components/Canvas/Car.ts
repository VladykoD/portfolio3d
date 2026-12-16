import { BufferGeometry, Group, Material, Mesh, Scene, Texture } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import gsap from 'gsap';
import {
  carPosition,
  carRotation,
  HandlePositionType,
  HandleRotationType,
  policePosition,
  policeRotation,
} from '../../assets/helpers/positions';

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

  private disposed = false;

  public load(): Promise<void> {
    return Promise.all([
      this.loadModel('car', '/models/not_fancy_car.glb', {
        position: { x: carPosition[0][0], y: carPosition[0][1], z: carPosition[0][2] },
        rotation: { x: 0, y: carRotation[0][0], z: 0 },
        scale: { x: 0.7, y: 0.7, z: 0.7 },
      }),
      this.loadModel('police', '/models/cybertruck2.glb', {
        position: { x: policePosition[0][0], y: policePosition[0][1], z: policePosition[0][2] },
        rotation: { x: 0, y: policeRotation[0][0], z: 0 },
        scale: { x: 0.2, y: 0.2, z: 0.2 },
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

          this.models[modelType] = gltf.scene;
          this.models[modelType]!.position.set(
            config.position.x,
            config.position.y,
            config.position.z,
          );
          this.models[modelType]!.scale.set(config.scale.x, config.scale.y, config.scale.z);
          this.models[modelType]!.rotation.set(
            config.rotation.x,
            config.rotation.y,
            config.rotation.z,
          );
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

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;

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
