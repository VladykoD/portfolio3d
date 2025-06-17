import { Group, Mesh, MeshLambertMaterial, SphereGeometry } from 'three';
import { TextureLoad } from '@/components/Canvas/TextureLoad';
import { HandlePositionType, moonPosition } from '@/assets/helpers/positions';
import gsap from 'gsap';
import { BLUE } from '@/assets/helpers/variables';

export class NightSky {
  private group: Group | null = null;

  constructor() {
    this.group = new Group();

    const geometrySun = new SphereGeometry(1, 32, 32);

    const moonTexture = TextureLoad.loadTexture('/img/eye.jpg', 2, 1);

    // Создаем материал
    const materialSun = new MeshLambertMaterial({
      map: moonTexture,
      color: BLUE,
      //emissive: BLUE,
      emissiveIntensity: 0.2,
    });

    const sun = new Mesh(geometrySun, materialSun);
    sun.position.set(-6, 4, 113);
    sun.rotation.set(Math.PI / 5, Math.PI * 1.2, 0);

    const sun2 = new Mesh(geometrySun, materialSun);
    sun2.position.set(6, 4, 113);
    sun2.rotation.set(-Math.PI * 1.8, -Math.PI * 1.2, 0);
    sun2.scale.setScalar(1.4);

    const sun3 = new Mesh(geometrySun, materialSun);
    sun3.position.set(2, 2, 113);
    sun3.rotation.set(-Math.PI * 1.8, -Math.PI * 1.2, 0);
    sun3.scale.setScalar(0.5);

    this.group.add(sun, sun2, sun3);
    this.group.position.set(0, 0, -50);
  }

  // Method to move models to specific positions
  public moveTo(slideIndex: number, multiplier: number) {
    // Move car
    this.moveModel(slideIndex, moonPosition, multiplier);
  }

  private moveModel(slideIndex: number, positionArray: HandlePositionType[], multiplier: number) {
    if (this.group && slideIndex >= 0 && slideIndex < positionArray.length) {
      // Move the model
      gsap.to(this.group!.position, {
        x: positionArray[slideIndex][0],
        y: positionArray[slideIndex][1],
        z: positionArray[slideIndex][2],
        duration: 0.3 * multiplier,
        delay: positionArray[slideIndex][4] * multiplier,
        ease: 'linear',
      });
    }
  }

  public getGroup(): Group {
    return this.group!;
  }

  public dispose() {
    if (this.group) {
      this.group = null;
    }
  }
}
