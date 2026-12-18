import { Group, Light, Scene } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import gsap from 'gsap';
import {
  carPosition,
  carRotation,
  HandlePositionType,
  HandleRotationType,
  policePosition,
  policeRotation,
} from '@/assets/helpers/positions';
import { bindCar, CarChase, CHASE_DEFAULTS } from './chase';
import {
  CAR_GROUND_OFFSET_Y,
  CAR_MODEL_PATHS,
  CAR_MODEL_SCALE,
  CarModelTransform,
  MARQUEE_PERIOD_SEC,
  SIREN_CONFIG,
} from './config';
import { releaseCarRoots } from './disposeCar';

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

  private marqueeProgress = 0;

  private sirenTime = 0;

  private sirenRed: number = CHASE_DEFAULTS.precinct.red;

  private sirenBlue: number = CHASE_DEFAULTS.precinct.blue;

  private chaseMotion = true;

  private disposed = false;

  public load(): Promise<void> {
    const uniformScale = { x: CAR_MODEL_SCALE, y: CAR_MODEL_SCALE, z: CAR_MODEL_SCALE };

    return Promise.all([
      this.loadModel('car', CAR_MODEL_PATHS.car, {
        position: { x: carPosition[0][0], y: carPosition[0][1], z: carPosition[0][2] },
        rotation: { x: 0, y: carRotation[0][0], z: 0 },
        scale: uniformScale,
      }),
      this.loadModel('police', CAR_MODEL_PATHS.police, {
        position: { x: policePosition[0][0], y: policePosition[0][1], z: policePosition[0][2] },
        rotation: { x: 0, y: policeRotation[0][0], z: 0 },
        scale: uniformScale,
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

  private loadModel(modelType: string, path: string, config: CarModelTransform): Promise<void> {
    return new Promise((resolve) => {
      this.loader.load(
        path,
        (gltf) => {
          if (this.disposed) {
            releaseCarRoots([gltf.scene]);
            resolve();
            return;
          }

          const rig = new Group();
          gltf.scene.scale.set(config.scale.x, config.scale.y, config.scale.z);
          gltf.scene.position.y = CAR_GROUND_OFFSET_Y;
          // Обе модели смотрят в −Z. Поворот π + π/2 ставит нос под углы слайдов.
          gltf.scene.rotation.y = Math.PI + Math.PI / 2;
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

  public getPoliceClones(): readonly Group[] {
    return this.policeClones;
  }

  public getMesh(modelType: string = 'car'): Group | null {
    return this.models[modelType];
  }

  public getChases(): readonly CarChase[] {
    return this.chases;
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;

    this.chases = [];

    const roots = [this.models.car, this.models.police, ...this.policeClones].filter(
      (root): root is Group => root !== null,
    );
    releaseCarRoots(roots);
    this.models.car = null;
    this.models.police = null;
    this.policeClones = [];
  }

  public update(delta: number) {
    if (this.disposed || this.chases.length === 0 || !this.chaseMotion) return;

    const dt = delta / 60;
    this.marqueeProgress = (this.marqueeProgress + dt / MARQUEE_PERIOD_SEC) % 1;
    this.sirenTime += dt;

    const pulse = (phase: number) => 0.5 - 0.5 * Math.cos(Math.PI * 2 * (phase % 1));
    this.sirenBlue = pulse(this.sirenTime / SIREN_CONFIG.periodSec + SIREN_CONFIG.blueStartPhase);
    this.sirenRed =
      this.sirenTime < SIREN_CONFIG.redDelaySec
        ? 0
        : pulse((this.sirenTime - SIREN_CONFIG.redDelaySec) / SIREN_CONFIG.periodSec);

    for (const chase of this.chases) {
      chase.scroll(this.marqueeProgress, 1);
      chase.siren(this.sirenRed, this.sirenBlue, CHASE_DEFAULTS.precinct.flash);
    }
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
    if (
      !model ||
      !this.isLoaded[modelType] ||
      slideIndex < 0 ||
      slideIndex >= positionArray.length
    ) {
      return;
    }

    const [x, y, z, posDuration, posDelay] = positionArray[slideIndex];
    const [rotY, rotDuration, rotDelay, rotEase] = rotationArray[slideIndex];

    gsap.killTweensOf(model.position);
    gsap.to(model.position, {
      x,
      y,
      z,
      duration: posDuration * multiplier,
      delay: posDelay * multiplier,
      ease: 'linear',
    });

    gsap.killTweensOf(model.rotation);
    gsap.to(model.rotation, {
      y: rotY,
      duration: rotDuration * multiplier,
      delay: rotDelay * multiplier,
      ease: rotEase,
    });
  }
}
