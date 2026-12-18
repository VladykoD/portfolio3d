import {
  BufferGeometry,
  FrontSide,
  Group,
  Material,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  Texture,
  TubeGeometry,
} from 'three';
import { TextureLoad } from '@/components/Preloader/TextureLoad';
import { BLUE, YELLOW } from '@/assets/helpers/variables';
import { STRIPE_CONFIG, StripeCurve } from './stripeCurve';

const ROAD_PLANE_CONFIG = {
  width: 100,
  height: 120,
  position: [0, -2, 36] as const,
  texturePath: '/img/grid-large.png',
  repeatX: 42,
  repeatY: 45,
} as const;

export class Road {
  private mesh: Mesh | null = null;

  private group: Group = new Group();

  private texture: Texture | null = null;

  constructor() {
    this.createPlane();
    this.createShape();
  }

  private createPlane() {
    this.texture = TextureLoad.loadTexture(
      ROAD_PLANE_CONFIG.texturePath,
      ROAD_PLANE_CONFIG.repeatX,
      ROAD_PLANE_CONFIG.repeatY,
    );

    // Используем BufferGeometry
    const planeGeometry = new PlaneGeometry(ROAD_PLANE_CONFIG.width, ROAD_PLANE_CONFIG.height, 1, 1);
    const planeMaterial = new MeshLambertMaterial({
      map: this.texture,
      side: FrontSide,
      color: BLUE,
      //  emissive: PURPLE,
      // emissiveIntensity: 0.3,
    });

    this.mesh = new Mesh(planeGeometry, planeMaterial);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.set(...ROAD_PLANE_CONFIG.position);

    // Оптимизация для статических объектов
    this.mesh.matrixAutoUpdate = false;
    this.mesh.updateMatrix();

    this.group.add(this.mesh);
  }

  private createShape() {
    const material = new MeshLambertMaterial({
      color: YELLOW,
      side: FrontSide,
      emissive: YELLOW,
      emissiveIntensity: 3,
    });

    this.group.add(this.createStripe(-1, material), this.createStripe(1, material));
  }

  private createStripe(side: number, material: MeshLambertMaterial) {
    const geometry = new TubeGeometry(
      new StripeCurve(side),
      STRIPE_CONFIG.tubularSegments,
      STRIPE_CONFIG.radius,
      STRIPE_CONFIG.radialSegments,
      false,
    );
    const mesh = new Mesh(geometry, material);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  public getGroup(): Group {
    return this.group!;
  }

  public dispose() {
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
    this.mesh = null;
    this.texture = null;
  }
}
