import {
  BufferGeometry,
  Float32BufferAttribute,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
} from 'three';
import { TextureLoad } from '@/components/Preloader/TextureLoad';
import { BLUE } from '@/assets/helpers/variables';
import { MOUNTAIN_Y } from './geometry';

/** Невысокие дальние гряды: [x, z, высота над MOUNTAIN_Y]. Нужны для силуэта по бокам на слайде 5. */
type RidgePoint = readonly [x: number, z: number, height: number];

const LEFT_DISTANT_RIDGE: readonly RidgePoint[] = [
  [-5, -22, 0],
  [-6.5, -19, 0.7],
  [-8, -16.5, 0.35],
  [-9.5, -14, 1.1],
  [-11, -11.5, 0.55],
  [-12.5, -9, 0.95],
  [-14, -6.5, 0.4],
  [-15.5, -4, 0.8],
  [-17, -1, 0],
];

const RIGHT_DISTANT_RIDGE: readonly RidgePoint[] = [
  [10, -22, 0],
  [11.5, -19, 0.6],
  [13, -16.5, 1.0],
  [14.5, -14, 0.45],
  [16, -11.5, 0.9],
  [17.5, -9, 0.5],
  [19, -6.5, 1.05],
  [20.5, -4, 0.4],
  [22, -1, 0],
];

const RIDGE_DEPTH = 3;

function createRidgeGeometry(points: readonly RidgePoint[]): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  points.forEach(([x, z, height], index) => {
    positions.push(x, MOUNTAIN_Y, z, x, MOUNTAIN_Y + height, z - RIDGE_DEPTH * 0.15);
    uvs.push(index / (points.length - 1), 0, index / (points.length - 1), 1);

    if (index < points.length - 1) {
      const a = index * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function ridgeMaterial() {
  return new MeshLambertMaterial({
    map: TextureLoad.loadTexture('/img/line-v.png', 20, 1),
    side: DoubleSide,
    color: BLUE,
  });
}

/** Добавляет дальний силуэт гор в группу Mountains. Очищается общим dispose() группы. */
export function addDistantSilhouette(group: Group): void {
  group.add(
    new Mesh(createRidgeGeometry(LEFT_DISTANT_RIDGE), ridgeMaterial()),
    new Mesh(createRidgeGeometry(RIGHT_DISTANT_RIDGE), ridgeMaterial()),
  );
}
