import {
  BoxGeometry,
  BufferGeometry,
  FrontSide,
  Group,
  Material,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  Texture,
} from 'three';
import { TextureLoad } from '@/components/Canvas/TextureLoad';
import { BLUE, YELLOW } from '@/assets/helpers/variables';

export class RoadPlane {
  private mesh: Mesh | null = null;
  private group: Group = new Group();
  private texture: Texture | null = null;

  constructor() {
    this.createPlane();
    this.createShape();
  }

  private createPlane() {
    this.texture = TextureLoad.loadTexture('/img/grid-large.png', 42, 45);

    // Используем BufferGeometry
    const planeGeometry = new PlaneGeometry(100, 120, 1, 1);
    const planeMaterial = new MeshLambertMaterial({
      map: this.texture,
      side: FrontSide,
      color: BLUE,
      //  emissive: PURPLE,
      // emissiveIntensity: 0.3,
    });

    this.mesh = new Mesh(planeGeometry, planeMaterial);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.set(0, -2, 36);

    // Оптимизация для статических объектов
    this.mesh.matrixAutoUpdate = false;
    this.mesh.updateMatrix();

    this.group.add(this.mesh);
  }

  private createShape() {
    const geometry = new BoxGeometry(0.02, 25, 0.02);

    const material = new MeshLambertMaterial({
      color: YELLOW,
      side: FrontSide,
      emissive: YELLOW,
      emissiveIntensity: 0.5,
    });

    const shapeMesh1 = new Mesh(geometry, material);
    const shapeMesh2 = new Mesh(geometry, material);
    shapeMesh1.rotation.x = -Math.PI / 2;
    //shapeMesh1.rotation.y = -Math.PI / 5;
    shapeMesh1.position.set(-1.45, -1.8, 70.2);

    shapeMesh2.rotation.x = -Math.PI / 2;
    // shapeMesh2.rotation.y = Math.PI / 5;
    shapeMesh2.position.set(1.45, -1.8, 70.2);

    this.group.add(shapeMesh1, shapeMesh2);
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
