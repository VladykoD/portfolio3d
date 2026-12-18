import { FrontSide, Group, Mesh, MeshLambertMaterial } from 'three';
import { TextureLoad } from '@/components/Preloader/TextureLoad';
import { BLUE } from '@/assets/helpers/variables';
import { LEFT_FORE, MOUNTAIN_Z, RIGHT_FORE } from '@/components/Canvas/Mountains/data';
import { addDistantSilhouette } from './distantSilhouette';
import {
  createMountainGeometry,
  createMountainStripGeometry,
  MOUNTAIN_BAND_COUNT,
  MOUNTAIN_BASE_X,
  MOUNTAIN_GAP_X,
  MOUNTAIN_START_Z,
  MOUNTAIN_WIDTH,
  MOUNTAIN_Y,
  TILE_LENGTH,
} from './geometry';

export class Mountains {
  private group: Group | null = null;

  constructor() {
    this.group = new Group();
    const mountainShift = (MOUNTAIN_WIDTH - 6) / 2;

    for (let band = 0; band < MOUNTAIN_BAND_COUNT; band++) {
      const offsetX = MOUNTAIN_BASE_X + mountainShift + MOUNTAIN_GAP_X + band * MOUNTAIN_WIDTH;

      const leftMountain = new Mesh(createMountainGeometry(MOUNTAIN_Z[0]), this.mountainMaterial());
      leftMountain.rotateX(-Math.PI / 2);
      leftMountain.position.set(-offsetX, MOUNTAIN_Y, MOUNTAIN_START_Z);

      const rightMountain = new Mesh(createMountainGeometry(MOUNTAIN_Z[1]), this.mountainMaterial());
      rightMountain.rotateX(-Math.PI / 2);
      rightMountain.position.set(offsetX, MOUNTAIN_Y, MOUNTAIN_START_Z);

      const beforeZ = MOUNTAIN_START_Z + TILE_LENGTH;
      const leftBefore = new Mesh(createMountainGeometry(MOUNTAIN_Z[0]), this.mountainMaterial());
      leftBefore.rotateX(-Math.PI / 2);
      leftBefore.position.set(-offsetX, MOUNTAIN_Y, beforeZ);

      const rightBefore = new Mesh(createMountainGeometry(MOUNTAIN_Z[1]), this.mountainMaterial());
      rightBefore.rotateX(-Math.PI / 2);
      rightBefore.position.set(offsetX, MOUNTAIN_Y, beforeZ);

      const leftStrip = new Mesh(
        createMountainStripGeometry(MOUNTAIN_Z[0], -1, LEFT_FORE, band),
        this.mountainMaterial(),
      );
      const rightStrip = new Mesh(
        createMountainStripGeometry(MOUNTAIN_Z[1], 1, RIGHT_FORE, band),
        this.mountainMaterial(),
      );

      this.group.add(leftMountain, rightMountain, leftBefore, rightBefore, leftStrip, rightStrip);
    }

    addDistantSilhouette(this.group);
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
    if (!this.group) return;

    this.group.children.forEach((child) => {
      if (!(child instanceof Mesh)) return;
      child.geometry.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((material) => material.dispose());
      } else {
        child.material.dispose();
      }
    });

    this.group.clear();
    this.group = null;
  }
}
