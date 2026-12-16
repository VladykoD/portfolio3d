import {
  BufferAttribute,
  BufferGeometry,
  FrontSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Vector2,
} from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { TextureLoad } from '@/components/Canvas/TextureLoad';
import { BLUE } from '@/assets/helpers/variables';

// https://threejs.org/docs/#api/en/geometries/ConeGeometry

export class TerrainPlane {
  private group: Group | null = null;

  constructor() {
    this.group = new Group();

    const mountain1 = this.createMountain(6, 16, 8, 16);
    mountain1.rotateX(-Math.PI / 2);
    mountain1.position.set(-4.61, -2.0, 67.9);

    const mountain2 = this.createMountain(6, 16, 8, 16);
    mountain2.rotateX(-Math.PI / 2);
    mountain2.position.set(4.61, -2.0, 67.9);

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

    this.group.add(mountain1, mountain2, city);
  }

  // создание горы с заданными параметрами
  private createMountain(
    width: number,
    height: number,
    widthSegments: number,
    heightSegments: number,
  ): Mesh {
    const geometry = new PlaneGeometry(width, height, widthSegments, heightSegments);

    const mountainTexture = TextureLoad.loadTexture('/img/line-v.png', 20, 1);

    const material = new MeshLambertMaterial({
      map: mountainTexture,
      side: FrontSide,
      color: BLUE,
      //emissive: PURPLE,
      // emissiveIntensity: 0.3,
    });

    const mountain = new Mesh(geometry, material);
    this.setNoise(mountain.geometry, new Vector2(1, 1), 1);

    return mountain;
  }

  public setNoise(g: BufferGeometry, uvShift: Vector2, amplitude: number) {
    const perlin = new ImprovedNoise();
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    const vec2 = new Vector2();

    if (!(uv instanceof BufferAttribute)) return;

    // Увеличиваем базовую амплитуду для большего разброса высот
    const heightAmplitude = amplitude * 0.9; // Увеличиваем множитель

    for (let i = 0; i < pos.count; i++) {
      vec2.fromBufferAttribute(uv, i);

      // Получаем нормализованные координаты от 0 до 1
      const normalizedX = vec2.x;
      // const normalizedY = vec2.y;

      // Создаем маску только для X (ширины), чтобы высота была одинаковой по Y
      const edgeMaskX = 1 - Math.pow(Math.abs(normalizedX - 0.5) * 2, 1.5); // Уменьшаем степень для более резких склонов

      // Для Y используем почти постоянное значение с небольшим затуханием на краях
      /*  const edgeMaskY =
        normalizedY > 0 && normalizedY < 1
          ? 1.0
          : Math.min(normalizedY / 0.05, (1 - normalizedY) / 0.05);
     */
      const edgeMaskY = 1;
      // Генерируем базовый шум
      vec2.add(uvShift).multiplyScalar(heightAmplitude * 5);

      let noise = 0;
      // Используем несколько слоев шума с разными частотами для создания более детализированного рельефа
      noise += perlin.noise(vec2.y * 0.5, vec2.x * 2, 0) * 1.2; // Усиливаем базовый шум
      //noise += perlin.noise(vec2.y * 1, vec2.x * 4, 0) * 0.7; // Добавляем средние детали
      //noise += perlin.noise(vec2.y * 2, vec2.x * 8, 0) * 0.3; // Добавляем мелкие детали

      // Используем абсолютное значение шума
      noise = Math.abs(noise);

      // Делаем горы более острыми, уменьшая степень для более выраженных пиков
      noise = Math.pow(noise, 0.25);

      // Применяем маску краёв
      const height = noise * heightAmplitude * edgeMaskX * edgeMaskY;

      // Добавляем более выраженные случайные пики
      if (edgeMaskX > 0.2) {
        // Расширяем область для пиков
        // Создаем более выраженные и разнообразные пики
        const spikeIntensity = Math.random() * Math.random(); // Квадратичное распределение для более редких высоких пиков
        const spike = spikeIntensity * 3.0 * heightAmplitude * edgeMaskX * edgeMaskY;
        pos.setZ(i, height + spike);
      } else {
        pos.setZ(i, height);
      }
    }

    pos.needsUpdate = true;
    g.computeVertexNormals();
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
