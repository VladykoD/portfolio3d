import {
  BufferGeometry,
  Group,
  Material,
  Mesh,
  // MeshLambertMaterial,
  PerspectiveCamera,
  // SphereGeometry,
  Vector3,
} from 'three';
// import { TextureLoad } from '@/components/Canvas/TextureLoad';
import { HandlePositionType, moonPosition } from '@/assets/helpers/positions';
import gsap from 'gsap';

const BOB_PX = 15;
const BOB_PERIOD = 8;
const BOB_DELAY = 1.35;
const LENS_PAD_PX = 2;

export class NightSky {
  private group: Group | null = null;

  private readonly meshes: Mesh[] = [];

  private readonly baseY: number[] = [];

  private time = 0;

  private readonly lenses: Mesh[] = [];

  private readonly world = new Vector3();

  constructor() {
    this.group = new Group();

    /*
    const geometrySun = new SphereGeometry(1, 32, 32);

    const bodyTexture = TextureLoad.loadTexture('/img/robot-background.webp');
    const lensTexture = TextureLoad.loadTexture('/img/robot-lens.webp');
    // +Z сферы (uv 0.25) — центр кадра корпуса
    bodyTexture.offset.x = 0.25;

    const bodyMaterial = new MeshLambertMaterial({
      map: bodyTexture,
    });
    const lensMaterial = new MeshLambertMaterial({
      map: lensTexture,
      transparent: true,
    });
    const lensAngle = Math.asin(0.5 * 1.3);
    const lensGeometry = new SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, lensAngle);
    const lensPos = lensGeometry.attributes.position;
    const lensUv = lensGeometry.attributes.uv;
    const lensRim = Math.sin(lensAngle) * 2;
    for (let i = 0; i < lensPos.count; i += 1) {
      lensUv.setXY(i, 0.5 + lensPos.getX(i) / lensRim, 0.5 + lensPos.getZ(i) / lensRim);
    }
    lensUv.needsUpdate = true;

    this.group.position.set(0, 0, -50);

    const place = (x: number, y: number, scale: number) => {
      const mesh = new Mesh(geometrySun, bodyMaterial);
      const lens = new Mesh(lensGeometry, lensMaterial);
      lens.renderOrder = 1;
      mesh.add(lens);
      mesh.position.set(x, y, 113);
      mesh.scale.setScalar(scale);
      this.group!.add(mesh);
      this.lenses.push(lens);
      this.meshes.push(mesh);
      this.baseY.push(y);
    };

    place(-6, 4, 1);
    place(6, 4, 1.4);
    place(2, 2, 0.5);
    */
  }

  public moveTo(slideIndex: number, multiplier: number) {
    this.moveModel(slideIndex, moonPosition, multiplier);
  }

  public update(delta: number, camera: PerspectiveCamera, viewHeight: number) {
    if (!this.group || viewHeight <= 0) return;

    this.time += (delta * 16.666) / 1000;
    const halfFov = (camera.fov * Math.PI) / 360;

    this.meshes.forEach((mesh, i) => {
      mesh.getWorldPosition(this.world);
      const dist = Math.max(camera.position.distanceTo(this.world), 0.001);
      const amp = (BOB_PX / viewHeight) * 2 * Math.tan(halfFov) * dist;
      const local = this.time - i * BOB_DELAY;
      const wave = local > 0 ? Math.sin((local / BOB_PERIOD) * Math.PI * 2) : 0;
      mesh.position.y = this.baseY[i] + wave * amp;

      const px = ((LENS_PAD_PX / viewHeight) * 2 * Math.tan(halfFov) * dist) / mesh.scale.x;
      this.lenses[i].scale.setScalar(1 + px);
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
