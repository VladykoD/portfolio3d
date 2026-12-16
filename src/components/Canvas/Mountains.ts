import {
  BufferGeometry,
  Float32BufferAttribute,
  FrontSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Vector3,
} from 'three';
import { TextureLoad } from '@/components/Canvas/TextureLoad';
import { tunnelAxis, tunnelLength } from '@/components/Canvas/Tunnel';
import { BLUE } from '@/assets/helpers/variables';

const MOUNTAIN_WIDTH = 10;

// вид сверху, последний слайд: [innerX, innerZ, outerX, outerZ], от дальнего края к туннелю
const LEFT_FORE = [
  [-4.2, 7.8, -10.8, 5.8],
  [-3.6, 8.15, -11.0, 7.2],
  [-3.0, 8.7, -11.05, 9.0],
  [-2.4, 9.45, -11.05, 11.0],
  [-1.5, 10.8, -10.4, 12.4],
  [-0.7, 12.2, -9.2, 13.5],
  [0.05, 13.5, -8.0, 14.6],
  [0.7, 14.5, -7.3, 15.4],
  [1.2, 15.5, -7.05, 16.2],
  [1.55, 16.2, -4.0, 16.35],
];

const RIGHT_FORE = [
  [12.8, 5.4, 18.2, 4.0],
  [11.8, 6.8, 18.0, 6.8],
  [11.0, 8.2, 17.7, 8.8],
  [10.4, 9.5, 17.4, 10.5],
  [10.1, 10.7, 17.2, 12.0],
  [9.5, 11.8, 17.0, 13.2],
  [8.3, 12.7, 16.6, 14.3],
  [7.0, 14.0, 16.2, 15.2],
  [6.3, 15.2, 14.5, 15.9],
  [6.0, 16.0, 11.5, 16.1],
];

// внутренний край от туннеля к дальнему краю, тот же контур что у жёлтой линии
export const FORE_INNER: Record<number, readonly (readonly [number, number])[]> = {
  [-1]: LEFT_FORE.map(([x, z]) => [x, z] as const).reverse(),
  [1]: RIGHT_FORE.map(([x, z]) => [x, z] as const).reverse(),
};

// один прогон setNoise; новый прогон — скилл mountain-noise
const MOUNTAIN_Z = [
  [
    0, 0.29459, 0.81399, 1.13194, 1.49305, 0.74846, 1.03693, 0.94153, 0, 0, 0.57711, 0.45839,
    1.70369, 0.5704, 0.38536, 0.41794, 0.49238, 0, 0, 0.3429, 0.47275, 0.9826, 1.97005, 1.28098,
    0.4274, 0.21521, 0, 0, 0.40187, 0.85067, 1.24837, 0.2621, 0.92539, 0.47424, 0.47928, 0, 0,
    0.25957, 0.7854, 1.54939, 1.40727, 1.68787, 0.66609, 0.3334, 0, 0, 0.20946, 1.01072, 0.89142,
    1.30143, 2.37795, 1.10844, 0.43981, 0, 0, 0.45687, 0.6031, 1.59978, 0.82637, 0.88286, 1.08544,
    0.74718, 0, 0, 0.32391, 0.87958, 0.70665, 1.59055, 1.06041, 0.64236, 0.44652, 0, 0, 0.67812,
    0.55669, 0.02315, 0.9998, 0.48445, 1.12447, 0.26832, 0, 0, 0.43472, 0.84653, 0.33025, 0.703,
    0.5931, 0.63204, 1.03734, 0, 0, 0.19383, 0.79536, 0.70138, 1.20516, 0.6936, 0.99629, 0.74615, 0,
    0, 0.4148, 0.48324, 1.55618, 0.48537, 1.36426, 0.51979, 0.17471, 0, 0, 0.49443, 0.63471,
    1.70492, 2.6516, 0.97517, 0.37454, 0.31913, 0, 0, 0.27805, 1.48508, 0.27502, 0.76754, 2.87863,
    0.35322, 0.25055, 0, 0, 0.34355, 0.6009, 0.61228, 1.20937, 0.63389, 0.3296, 0.32774, 0, 0,
    0.54152, 0.76167, 1.0777, 1.81013, 1.75217, 1.04389, 0.31823, 0, 0, 0.3478, 1.27515, 1.00894,
    0.48053, 0.56064, 1.12691, 0.43225, 0,
  ],
  [
    0, 0.39782, 0.55126, 0.94762, 0.83425, 0.61153, 0.40616, 0.09589, 0, 0, 0.94835, 0.52808,
    1.07706, 1.86745, 0.37883, 0.27856, 1.02041, 0, 0, 0.30613, 0.52164, 2.28628, 0.49113, 0.40721,
    0.5465, 0.80758, 0, 0, 0.76818, 0.33615, 2.06092, 0.43742, 1.86984, 0.66838, 0.21293, 0, 0,
    0.50823, 0.47956, 0.7026, 1.78049, 0.89709, 0.70903, 0.19447, 0, 0, 0.19889, 0.60101, 0.60321,
    1.56858, 1.6096, 1.19454, 1.04135, 0, 0, 0.98044, 0.56069, 2.54781, 1.75089, 1.21265, 0.52317,
    0.40871, 0, 0, 0.33698, 0.91716, 0.79462, 0.8106, 1.08344, 1.5581, 1.10237, 0, 0, 0.96584,
    1.261, 0.06984, 0.80131, 0.72928, 0.60153, 0.52071, 0, 0, 0.63536, 0.69247, 1.58541, 0.72147,
    0.57647, 0.72249, 0.47237, 0, 0, 0.21409, 0.54438, 0.70632, 1.34015, 1.0315, 0.64518, 0.34766,
    0, 0, 0.25184, 1.35435, 0.55297, 0.54363, 2.69295, 0.40605, 0.61883, 0, 0, 0.81693, 0.88065,
    0.74531, 0.96318, 1.41274, 0.7511, 0.98212, 0, 0, 0.39983, 1.51536, 0.51155, 1.48497, 1.40994,
    1.23853, 0.15087, 0, 0, 0.9756, 1.15515, 0.878, 1.10548, 0.8713, 0.69188, 0.41113, 0, 0, 0.5037,
    0.6019, 1.03156, 0.79348, 0.58037, 0.65159, 0.6286, 0, 0, 1.05491, 0.49835, 1.16993, 0.58065,
    0.8547, 0.72203, 0.57572, 0,
  ],
];

export class TerrainPlane {
  private group: Group | null = null;

  constructor() {
    this.group = new Group();

    const mountainShift = (MOUNTAIN_WIDTH - 6) / 2;
    const mountain1 = this.createMountain(MOUNTAIN_Z[0]);
    mountain1.rotateX(-Math.PI / 2);
    mountain1.position.set(-4.61 - mountainShift - 0.4, -2.0, 67.9);

    const mountain2 = this.createMountain(MOUNTAIN_Z[1]);
    mountain2.rotateX(-Math.PI / 2);
    mountain2.position.set(4.61 + mountainShift + 0.4, -2.0, 67.9);

    const cityWidth = 60;
    const cityHeight = cityWidth * (194 / 1024);
    const city = new Mesh(
      new PlaneGeometry(cityWidth, cityHeight),
      new MeshBasicMaterial({
        map: TextureLoad.loadTexture('/img/city-skyline.png'),
        transparent: true,
        alphaTest: 0.1,
        side: FrontSide,
      }),
    );
    // z=-6 был в 22.5 от камеры последнего слайда; на 30% дальше
    city.position.set(0, -2 + cityHeight / 2, -12.75);

    const alongLeft = this.createMountainStrip(MOUNTAIN_Z[0], -1, LEFT_FORE);
    const alongRight = this.createMountainStrip(MOUNTAIN_Z[1], 1, RIGHT_FORE);

    this.group.add(mountain1, mountain2, alongLeft, alongRight, city);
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
  private createMountainStrip(
    heights: number[],
    side: number,
    sections: readonly (readonly number[])[],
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
        const lateral = side * offset + (col / (cols - 1) - 0.5) * MOUNTAIN_WIDTH;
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
        positions[vi * 3] = ix + (ox - ix) * t;
        positions[vi * 3 + 1] = -2 + this.ridgeHeight(heights, iz, foreCol) * fall;
        positions[vi * 3 + 2] = iz + (oz - iz) * t;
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
