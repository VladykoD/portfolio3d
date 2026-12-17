import {
  BufferGeometry,
  Curve,
  FrontSide,
  Group,
  Material,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  Texture,
  TubeGeometry,
  Vector3,
} from 'three';
import { TextureLoad } from '@/components/Canvas/TextureLoad';
import { tunnelAxis, tunnelLength } from '@/components/Canvas/RoadMarkings/RoadMarkings';
import { FORE_INNER } from '@/components/Canvas/Mountains/data';
import { BLUE, YELLOW } from '@/assets/helpers/variables';

const STRIPE_Y = -1.92;
const STRIPE_OFFSET = 1.85;
const STRIPE_RADIUS = 0.04;
const STRIPE_START_Z = 82.7;

class StripeCurve extends Curve<Vector3> {
  private readonly length: number;

  private readonly lead: number;

  private readonly total: number;

  private readonly point = new Vector3();

  private readonly tangent = new Vector3();

  private readonly start = new Vector3();

  private readonly backX: number;

  private readonly backZ: number;

  private readonly extra: Vector3[];

  private readonly extraLength: number;

  constructor(private readonly side: number) {
    super();
    this.length = tunnelLength();

    const startTangent = new Vector3();
    tunnelAxis(0, this.start, startTangent);
    const startHoriz = Math.hypot(startTangent.x, startTangent.z) || 1;
    this.backX = -startTangent.x / startHoriz;
    this.backZ = -startTangent.z / startHoriz;
    this.lead = (STRIPE_START_Z - this.start.z) / this.backZ;

    const end = new Vector3();
    const endTangent = new Vector3();
    tunnelAxis(1, end, endTangent);
    const endHoriz = Math.hypot(endTangent.x, endTangent.z) || 1;
    const join = new Vector3(
      end.x + (-endTangent.z / endHoriz) * this.side * STRIPE_OFFSET,
      STRIPE_Y,
      end.z + (endTangent.x / endHoriz) * this.side * STRIPE_OFFSET,
    );
    const ahead = new Vector3(
      join.x + (endTangent.x / endHoriz) * 2.4,
      STRIPE_Y,
      join.z + (endTangent.z / endHoriz) * 2.4,
    );
    const rim = FORE_INNER[this.side].map(([x, z]) => new Vector3(x, STRIPE_Y, z));
    this.extra = [join, ahead, ...rim];
    this.extraLength = this.extra.reduce(
      (sum, point, index) => sum + (index === 0 ? 0 : this.extra[index - 1].distanceTo(point)),
      0,
    );
    this.total = this.lead + this.length + this.extraLength;
  }

  getPoint(t: number, target = new Vector3()) {
    const dist = t * this.total - this.lead;

    if (dist > this.length) {
      let remain = dist - this.length;

      for (let i = 0; i < this.extra.length - 1; i++) {
        const from = this.extra[i];
        const to = this.extra[i + 1];
        const span = from.distanceTo(to) || 1;
        if (remain <= span || i === this.extra.length - 2) {
          return target.lerpVectors(from, to, Math.min(1, remain / span));
        }
        remain -= span;
      }
    }

    let nx: number;
    let nz: number;

    if (dist <= 0) {
      const back = -dist;
      this.point.set(
        this.start.x + this.backX * back,
        this.start.y,
        this.start.z + this.backZ * back,
      );
      nx = this.backZ;
      nz = -this.backX;
    } else {
      tunnelAxis(Math.min(1, dist / this.length), this.point, this.tangent);
      const horiz = Math.hypot(this.tangent.x, this.tangent.z) || 1;
      nx = -this.tangent.z / horiz;
      nz = this.tangent.x / horiz;
    }

    const lateral = this.side * STRIPE_OFFSET;
    target.set(this.point.x + nx * lateral, STRIPE_Y, this.point.z + nz * lateral);
    return target;
  }
}

export class Road {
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
    const material = new MeshLambertMaterial({
      color: YELLOW,
      side: FrontSide,
      emissive: YELLOW,
      emissiveIntensity: 0.5,
    });

    this.group.add(this.createStripe(-1, material), this.createStripe(1, material));
  }

  private createStripe(side: number, material: MeshLambertMaterial) {
    const geometry = new TubeGeometry(new StripeCurve(side), 240, STRIPE_RADIUS, 4, false);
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
