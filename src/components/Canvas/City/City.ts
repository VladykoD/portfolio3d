import { FrontSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { TextureLoad } from '@/components/Preloader/TextureLoad';

export class City {
  private group: Group | null = null;

  constructor() {
    this.group = new Group();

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
    // Дистанция от камеры последнего слайда (z=16.5) увеличена ещё на 60%.
    city.position.set(0, -3.6 + cityHeight / 2, -44.35);

    this.group.add(city);
  }

  public getGroup(): Group {
    return this.group!;
  }

  public dispose() {
    if (!this.group) return;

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
