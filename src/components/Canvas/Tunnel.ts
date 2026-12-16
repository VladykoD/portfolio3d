import {
  BackSide,
  BufferGeometry,
  CatmullRomCurve3,
  FrontSide,
  Group,
  Material,
  Mesh,
  MeshLambertMaterial,
  RingGeometry,
  Texture,
  TubeGeometry,
  Vector3,
} from 'three';
import { TextureLoad } from '@/components/Canvas/TextureLoad';
import { YELLOW } from '@/assets/helpers/variables';

const pointsTunnel = [
  new Vector3(-4, 0, 42),
  new Vector3(-4, 0, 32),
  new Vector3(0, 0, 24),
  new Vector3(-4, 0, 16),
  new Vector3(0, 0, 8),
  new Vector3(0, 0, 5),
];

export class Tunnel {
  private mesh: Mesh | null = null;

  private group: Group | null = null;

  private tubeTexture: Texture | null = null;

  private textOffset = 0;

  private speed = 0.0000002;

  constructor() {
    this.group = new Group();

    const curve = new CatmullRomCurve3(pointsTunnel);
    const tubeGeometry = new TubeGeometry(curve, 52, 2, 8, false);
    this.tubeTexture = TextureLoad.loadTexture('/img/line-h.png', 1, 20);

    const tubeMaterial = new MeshLambertMaterial({
      color: YELLOW,
      side: BackSide,
      map: this.tubeTexture,
      transparent: true,
      opacity: 1,
      emissive: YELLOW,
      emissiveIntensity: 1,
    });

    this.mesh = new Mesh(tubeGeometry, tubeMaterial);
    this.mesh.position.set(4, -1, 15);
    this.mesh.matrixAutoUpdate = false;
    this.mesh.updateMatrix();

    this.group.add(this.mesh);
    this.addArch();
  }

  private addArch() {
    const ringGeometry = new RingGeometry(1.99, 2.01, 8, 1);
    const ringMaterial = new MeshLambertMaterial({
      color: YELLOW,
      side: FrontSide,
      emissive: YELLOW,
      emissiveIntensity: 0.5,
    });

    const ringMesh1 = new Mesh(ringGeometry, ringMaterial);
    ringMesh1.position.set(0, -1, 57);

    const ringMesh2 = new Mesh(ringGeometry, ringMaterial);
    ringMesh2.position.set(4, -1, 20);

    this.group?.add(ringMesh1, ringMesh2);
  }

  public getGroup(): Group {
    return this.group!;
  }

  public update(delta: number) {
    if (!this.tubeTexture) return;

    const deltaSeconds = (delta * 16.666) / 1000;
    this.textOffset = (this.textOffset + this.speed * deltaSeconds) % 1;
    this.tubeTexture.offset.x = this.textOffset;
  }

  public dispose() {
    if (!this.group) return;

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
    this.group.clear();
    this.group = null;
    this.mesh = null;
    this.tubeTexture = null;
  }
}
