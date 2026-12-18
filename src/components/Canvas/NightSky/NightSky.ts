import {
  BufferGeometry,
  Group,
  Material,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  SphereGeometry,
  Vector3,
} from 'three';
import { TextureLoad } from '@/components/Preloader/TextureLoad';
import { HandlePositionType, moonPosition } from '@/assets/helpers/positions';
import gsap from 'gsap';
import GUI from 'lil-gui';
import {
  DRONE_BODY_TINT,
  DRONE_MOTION,
  DronePlacement,
  MAIN_DRONE_SLIDES,
  MIRROR_DRONE_SLIDES,
} from './drone/droneConfig';
import { mountDroneDebug } from './drone/droneDebug';
import { DroneSpotlight } from './drone/DroneSpotlight';

interface Drone {
  label: string;
  slides: DronePlacement[];
  mesh: Mesh;
  lens: Mesh;
  baseY: number;
  spotlight: DroneSpotlight;
}

export class NightSky {
  private group: Group | null = null;

  private readonly drones: Drone[] = [];

  private time = 0;

  private readonly world = new Vector3();

  private readonly carPoint = new Vector3();

  private readonly droneScale = new Vector3();

  private slideIndex = 0;

  constructor() {
    this.group = new Group();

    const bodyGeometry = new SphereGeometry(1, 32, 32);

    const bodyTexture = TextureLoad.loadTexture('/img/robot-background.webp');
    const lensTexture = TextureLoad.loadTexture('/img/robot-lens.webp');
    // +Z сферы (uv 0.25) — центр кадра корпуса
    bodyTexture.offset.x = 0.25;

    const bodyMaterial = new MeshLambertMaterial({
      map: bodyTexture,
      color: DRONE_BODY_TINT,
    });
    const lensMaterial = new MeshLambertMaterial({
      map: lensTexture,
      transparent: true,
    });
    const lensGeometry = this.createLensGeometry();

    this.group.position.set(0, 0, -50);

    this.drones.push(
      this.placeDrone(
        'зеркальный',
        MIRROR_DRONE_SLIDES,
        bodyGeometry,
        bodyMaterial,
        lensGeometry,
        lensMaterial,
      ),
      this.placeDrone(
        'главный',
        MAIN_DRONE_SLIDES,
        bodyGeometry,
        bodyMaterial,
        lensGeometry,
        lensMaterial,
      ),
    );
  }

  private createLensGeometry() {
    const lensAngle = Math.asin(0.5 * 1.3);
    const lensGeometry = new SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, lensAngle);
    const lensPos = lensGeometry.attributes.position;
    const lensUv = lensGeometry.attributes.uv;
    const lensRim = Math.sin(lensAngle) * 2;
    for (let i = 0; i < lensPos.count; i += 1) {
      lensUv.setXY(i, 0.5 + lensPos.getX(i) / lensRim, 0.5 + lensPos.getZ(i) / lensRim);
    }
    lensUv.needsUpdate = true;
    return lensGeometry;
  }

  private placeDrone(
    label: string,
    slides: DronePlacement[],
    bodyGeometry: SphereGeometry,
    bodyMaterial: MeshLambertMaterial,
    lensGeometry: SphereGeometry,
    lensMaterial: MeshLambertMaterial,
  ): Drone {
    const placement = slides[0];
    const mesh = new Mesh(bodyGeometry, bodyMaterial);
    const lens = new Mesh(lensGeometry, lensMaterial);
    lens.renderOrder = 1;
    // Шапка линзы построена на +Y. Камера смотрит на +Z, без поворота линза на дальней стороне.
    lens.rotation.set(Math.PI / 2, Math.PI, 0);
    mesh.add(lens);
    mesh.position.set(placement.x, placement.y, placement.z);
    mesh.scale.setScalar(placement.scale);
    this.group!.add(mesh);

    return {
      label,
      slides,
      mesh,
      lens,
      baseY: placement.y,
      spotlight: new DroneSpotlight(this.group!),
    };
  }

  public mountDebug(gui: GUI | null, getSlideIndex: () => number) {
    if (!gui) return;
    mountDroneDebug(gui, this.drones, getSlideIndex, () => {
      this.slideIndex = getSlideIndex();
      this.applySlidePlacements(false, 1);
    });
  }

  public getSlidePlacements() {
    return this.drones.map((drone) => ({
      label: drone.label,
      slides: drone.slides,
    }));
  }

  public moveTo(slideIndex: number, multiplier: number) {
    this.slideIndex = slideIndex;
    this.moveModel(slideIndex, moonPosition, multiplier);
    this.applySlidePlacements(true, multiplier);
  }

  private applySlidePlacements(animate: boolean, multiplier: number) {
    const moon = moonPosition[this.slideIndex];
    const duration = animate && moon ? moon[3] * multiplier : 0;
    const delay = animate && moon ? moon[4] * multiplier : 0;
    const ease = moon?.[5] ?? 'linear';

    this.drones.forEach((drone) => {
      const placement = drone.slides[this.slideIndex];
      if (!placement) return;

      gsap.killTweensOf(drone.mesh.position);
      gsap.killTweensOf(drone);

      if (!animate) {
        drone.mesh.position.x = placement.x;
        drone.mesh.position.z = placement.z;
        drone.baseY = placement.y;
        drone.mesh.position.y = placement.y;
        drone.mesh.scale.setScalar(placement.scale);
        return;
      }

      gsap.to(drone.mesh.position, {
        x: placement.x,
        z: placement.z,
        duration,
        delay,
        ease,
      });
      gsap.to(drone, {
        baseY: placement.y,
        duration,
        delay,
        ease,
      });
      drone.mesh.scale.setScalar(placement.scale);
    });
  }

  public update(
    delta: number,
    camera: PerspectiveCamera,
    viewHeight: number,
    car: Object3D | null,
  ) {
    if (!this.group || viewHeight <= 0) return;

    this.time += (delta * 16.666) / 1000;
    const halfFov = (camera.fov * Math.PI) / 360;
    car?.getWorldPosition(this.carPoint);

    this.drones.forEach((drone, i) => {
      const { mesh } = drone;
      mesh.getWorldPosition(this.world);
      const dist = Math.max(camera.position.distanceTo(this.world), 0.001);
      const amp = (DRONE_MOTION.bobPx / viewHeight) * 2 * Math.tan(halfFov) * dist;
      const local = this.time - i * DRONE_MOTION.bobDelay;
      const wave = local > 0 ? Math.sin((local / DRONE_MOTION.bobPeriod) * Math.PI * 2) : 0;
      mesh.position.y = drone.baseY + wave * amp;

      const px =
        ((DRONE_MOTION.lensPadPx / viewHeight) * 2 * Math.tan(halfFov) * dist) / mesh.scale.x;
      drone.lens.scale.setScalar(1 + px);
      if (car) mesh.lookAt(this.carPoint);
    });

    this.updateSpotlight(car);
  }

  private updateSpotlight(car: Object3D | null) {
    this.drones.forEach((drone) => {
      if (!car) {
        drone.spotlight.setVisible(false);
        return;
      }

      drone.spotlight.setVisible(true);
      drone.mesh.getWorldPosition(this.world);
      drone.mesh.getWorldScale(this.droneScale);
      drone.spotlight.update(this.world, this.droneScale.x, this.carPoint);
    });
  }

  private moveModel(slideIndex: number, positionArray: HandlePositionType[], multiplier: number) {
    if (this.group && slideIndex >= 0 && slideIndex < positionArray.length) {
      gsap.killTweensOf(this.group.position);
      gsap.to(this.group.position, {
        x: positionArray[slideIndex][0],
        y: positionArray[slideIndex][1],
        z: positionArray[slideIndex][2],
        duration: 0.3 * multiplier,
        delay: positionArray[slideIndex][4] * multiplier,
        ease: 'linear',
      });
    }
  }

  public getGroup(): Group {
    return this.group!;
  }

  public dispose() {
    if (!this.group) return;

    gsap.killTweensOf(this.group.position);
    this.drones.forEach((drone) => {
      gsap.killTweensOf(drone.mesh.position);
      gsap.killTweensOf(drone);
      drone.spotlight.dispose();
    });

    const geometries = new Set<BufferGeometry>();
    const materials = new Set<Material>();

    this.group.traverse((child) => {
      if (!(child instanceof Mesh)) return;

      geometries.add(child.geometry);
      const list = Array.isArray(child.material) ? child.material : [child.material];
      list.forEach((material) => materials.add(material));
    });

    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    this.group = null;
  }
}
