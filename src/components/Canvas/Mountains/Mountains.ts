import {
  BufferGeometry,
  Float32BufferAttribute,
  FrontSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  Vector3,
} from 'three';
import { TextureLoad } from '@/components/Canvas/TextureLoad';
import { tunnelAxis, tunnelLength } from '@/components/Canvas/RoadMarkings/RoadMarkings';
import { BLUE } from '@/assets/helpers/variables';
import { LEFT_FORE, MOUNTAIN_Z, RIGHT_FORE } from '@/components/Canvas/Mountains/data';

const MOUNTAIN_WIDTH = 8;

export class Mountains {
  private group: Group | null = null;

  constructor() {
    this.group = new Group();

    const mountainShift = (MOUNTAIN_WIDTH - 6) / 2;

    for (let band = 0; band < 3; band++) {
      const mountain1 = this.createMountain(MOUNTAIN_Z[0]);
      mountain1.rotateX(-Math.PI / 2);
      mountain1.position.set(-4.61 - mountainShift - 0.4 - band * MOUNTAIN_WIDTH, -2.0, 67.9);

      const mountain2 = this.createMountain(MOUNTAIN_Z[1]);
      mountain2.rotateX(-Math.PI / 2);
      mountain2.position.set(4.61 + mountainShift + 0.4 + band * MOUNTAIN_WIDTH, -2.0, 67.9);

      this.group.add(
        mountain1,
        mountain2,
        this.createMountainStrip(MOUNTAIN_Z[0], -1, LEFT_FORE, band),
        this.createMountainStrip(MOUNTAIN_Z[1], 1, RIGHT_FORE, band),
      );
    }
  }

  private createMountain(heights: number[]): Mesh {
    const geometry = new PlaneGeometry(MOUNTAIN_WIDTH, 16, 8, 16);
    const pos = geometry.attributes.position;

    if (heights.length !== pos.count) throw new Error('mountain vertex count');

    for (let i = 0; i < heights.length; i++) pos.setZ(i, heights[i]);
    pos.needsUpdate = true;
    geometry.computeVertexNormals();

    return new Mesh(geometry, this.mountainMaterial());
  }

  // side: -1 слева от оси туннеля, 1 справа. Внутренний край у радиуса трубы 2.
  // sections — продолжение той же сетки после конца туннеля, от дальнего края к туннелю.
  // band: 0 внутренний ряд, 1 и 2 снаружи. Сдвиг равен ширине ряда.
  private createMountainStrip(
    heights: number[],
    side: number,
    sections: readonly (readonly number[])[],
    band: number,
  ): Mesh {
    const length = tunnelLength();
    const lead = 4;
    const total = length + lead;
    const segments = Math.max(1, Math.round(total));
    const offset = 5 + (MOUNTAIN_WIDTH - 6) / 2;
    const cols = 9;
    const rows = segments + 1 + sections.length;
    const positions = new Float32Array(rows * cols * 3);
    const uvs = new Float32Array(rows * cols * 2);
    const indices: number[] = [];
    const point = new Vector3();
    const tangent = new Vector3();
    const start = new Vector3();

    tunnelAxis(0, start, tangent);
    const startHoriz = Math.hypot(tangent.x, tangent.z) || 1;
    const bx = -tangent.x / startHoriz;
    const bz = -tangent.z / startHoriz;
    const startNx = -tangent.z / startHoriz;
    const startNz = tangent.x / startHoriz;

    for (let row = 0; row <= segments; row++) {
      const dist = (row / segments) * total - lead;
      let nx: number;
      let nz: number;

      if (dist < 0) {
        point.set(start.x + bx * -dist, start.y, start.z + bz * -dist);
        nx = startNx;
        nz = startNz;
      } else {
        tunnelAxis(dist / length, point, tangent);
        const horiz = Math.hypot(tangent.x, tangent.z) || 1;
        nx = -tangent.z / horiz;
        nz = tangent.x / horiz;
      }

      const along = dist < 0 ? dist + 16 : dist;

      for (let col = 0; col < cols; col++) {
        const lateral =
          side * (offset + band * MOUNTAIN_WIDTH) + (col / (cols - 1) - 0.5) * MOUNTAIN_WIDTH;
        const i = row * cols + col;
        positions[i * 3] = point.x + nx * lateral;
        positions[i * 3 + 1] = -2 + this.ridgeHeight(heights, along, col);
        positions[i * 3 + 2] = point.z + nz * lateral;
        uvs[i * 2] = col / (cols - 1);
        uvs[i * 2 + 1] = dist / 16;
      }
    }

    for (let i = 0; i < sections.length; i++) {
      const section = sections.length - 1 - i;
      const [ix, iz, ox, oz] = sections[section];
      const fall =
        section === 0 ? 0.25 : section === 1 ? 0.65 : section === sections.length - 1 ? 0.8 : 1;
      const row = segments + 1 + i;

      for (let col = 0; col < cols; col++) {
        // слева col 0 полосы — внешний край, у секции col 0 — внутренний
        const t = side === 1 ? col / (cols - 1) : 1 - col / (cols - 1);
        const foreCol = side === 1 ? col : cols - 1 - col;
        const vi = row * cols + col;
        const dx = ox - ix;
        const dz = oz - iz;
        positions[vi * 3] = ix + dx * (t + band);
        positions[vi * 3 + 1] = -2 + this.ridgeHeight(heights, iz, foreCol) * fall;
        positions[vi * 3 + 2] = iz + dz * (t + band);
        uvs[vi * 2] = col / (cols - 1);
        uvs[vi * 2 + 1] = iz / 16;
      }
    }

    for (let row = 0; row < rows - 1; row++) {
      for (let col = 0; col < cols - 1; col++) {
        const a = row * cols + col;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    return new Mesh(geometry, this.mountainMaterial());
  }

  private ridgeHeight(heights: number[], dist: number, col: number) {
    const cols = 9;
    const tile = (dist % 16) / 16;
    const rowF = (1 - tile) * 16;
    const r0 = Math.min(15, Math.floor(rowF));
    const f = rowF - r0;
    let h = heights[r0 * cols + col] * (1 - f) + heights[(r0 + 1) * cols + col] * f;

    if (tile > 0.88) {
      const k = (tile - 0.88) / 0.12;
      h = h * (1 - k) + heights[16 * cols + col] * k;
    }

    return h;
  }

  private mountainMaterial() {
    return new MeshLambertMaterial({
      map: TextureLoad.loadTexture('/img/line-v.png', 20, 1),
      side: FrontSide,
      color: BLUE,
    });
  }

  public getGroup(): Group {
    return this.group!;
  }

  public dispose() {
    if (this.group) {
      this.group.children.forEach((child) => {
        if (child instanceof Mesh) {
          child.geometry.dispose();

          if (Array.isArray(child.material)) {
            child.material.forEach((material) => material.dispose());
          } else {
            child.material.dispose();
          }
        }
      });

      this.group.clear();
      this.group = null;
    }
  }
}
