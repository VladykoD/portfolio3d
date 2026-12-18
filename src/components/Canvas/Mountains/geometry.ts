import { BufferGeometry, Float32BufferAttribute, PlaneGeometry, Vector3 } from 'three';
import { tunnelAxis, tunnelLength } from '@/components/Canvas/RoadMarkings/RoadMarkings';

export const MOUNTAIN_WIDTH = 8;
export const MOUNTAIN_BAND_COUNT = 3;
export const MOUNTAIN_BASE_X = 4.61;
export const MOUNTAIN_GAP_X = 0.4;
export const MOUNTAIN_Y = -2.0;
export const MOUNTAIN_START_Z = 67.9;

const GRID_COLS = 9;
const TILE_LENGTH = 16;

export function sampleRidgeHeight(heights: number[], dist: number, col: number): number {
  const tile = (dist % TILE_LENGTH) / TILE_LENGTH;
  const rowF = (1 - tile) * TILE_LENGTH;
  const r0 = Math.min(15, Math.floor(rowF));
  const f = rowF - r0;
  let h = heights[r0 * GRID_COLS + col] * (1 - f) + heights[(r0 + 1) * GRID_COLS + col] * f;

  if (tile > 0.88) {
    const k = (tile - 0.88) / 0.12;
    h = h * (1 - k) + heights[TILE_LENGTH * GRID_COLS + col] * k;
  }

  return h;
}

export function createMountainGeometry(heights: number[]): PlaneGeometry {
  const geometry = new PlaneGeometry(MOUNTAIN_WIDTH, TILE_LENGTH, GRID_COLS - 1, TILE_LENGTH);
  const pos = geometry.attributes.position;

  if (heights.length !== pos.count) throw new Error('mountain vertex count');

  for (let i = 0; i < heights.length; i++) pos.setZ(i, heights[i]);
  pos.needsUpdate = true;
  geometry.computeVertexNormals();

  return geometry;
}

// side: -1 слева от оси туннеля, 1 справа. Внутренний край у радиуса трубы 2.
// sections — продолжение той же сетки после конца туннеля, от дальнего края к туннелю.
// band: 0 внутренний ряд, 1 и 2 снаружи. Сдвиг равен ширине ряда.
export function createMountainStripGeometry(
  heights: number[],
  side: number,
  sections: readonly (readonly number[])[],
  band: number,
): BufferGeometry {
  const length = tunnelLength();
  const lead = 4;
  const total = length + lead;
  const segments = Math.max(1, Math.round(total));
  const offset = 5 + (MOUNTAIN_WIDTH - 6) / 2;
  const rows = segments + 1 + sections.length;
  const positions = new Float32Array(rows * GRID_COLS * 3);
  const uvs = new Float32Array(rows * GRID_COLS * 2);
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

    const along = dist < 0 ? dist + TILE_LENGTH : dist;

    for (let col = 0; col < GRID_COLS; col++) {
      const lateral =
        side * (offset + band * MOUNTAIN_WIDTH) + (col / (GRID_COLS - 1) - 0.5) * MOUNTAIN_WIDTH;
      const i = row * GRID_COLS + col;
      positions[i * 3] = point.x + nx * lateral;
      positions[i * 3 + 1] = MOUNTAIN_Y + sampleRidgeHeight(heights, along, col);
      positions[i * 3 + 2] = point.z + nz * lateral;
      uvs[i * 2] = col / (GRID_COLS - 1);
      uvs[i * 2 + 1] = dist / TILE_LENGTH;
    }
  }

  for (let i = 0; i < sections.length; i++) {
    const section = sections.length - 1 - i;
    const [ix, iz, ox, oz] = sections[section];
    const fall =
      section === 0 ? 0.25 : section === 1 ? 0.65 : section === sections.length - 1 ? 0.8 : 1;
    const row = segments + 1 + i;

    for (let col = 0; col < GRID_COLS; col++) {
      // слева col 0 полосы — внешний край, у секции col 0 — внутренний
      const t = side === 1 ? col / (GRID_COLS - 1) : 1 - col / (GRID_COLS - 1);
      const foreCol = side === 1 ? col : GRID_COLS - 1 - col;
      const vi = row * GRID_COLS + col;
      const dx = ox - ix;
      const dz = oz - iz;
      positions[vi * 3] = ix + dx * (t + band);
      positions[vi * 3 + 1] = MOUNTAIN_Y + sampleRidgeHeight(heights, iz, foreCol) * fall;
      positions[vi * 3 + 2] = iz + dz * (t + band);
      uvs[vi * 2] = col / (GRID_COLS - 1);
      uvs[vi * 2 + 1] = iz / TILE_LENGTH;
    }
  }

  for (let row = 0; row < rows - 1; row++) {
    for (let col = 0; col < GRID_COLS - 1; col++) {
      const a = row * GRID_COLS + col;
      const b = a + 1;
      const c = a + GRID_COLS;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}
