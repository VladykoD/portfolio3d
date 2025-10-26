import { DirectionalLight, Fog, PerspectiveCamera, Scene, Texture, WebGLRenderer } from 'three';
import { FrameHandler } from '@/assets/helpers/FrameHandler';
// @ts-ignore
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { Car } from '@/components/Canvas/Car';
import { RoadPlane } from '@/components/Canvas/Road';
import { Tunnel } from '@/components/Canvas/Tunnel';
import { NightSky } from '@/components/Canvas/NightSky';
import { TerrainPlane } from '@/components/Canvas/Mountains';
// @ts-ignore
import GUI from 'three/examples/jsm/libs/lil-gui.module.min';
import gsap from 'gsap';
import {
  cameraPosition,
  cameraRotation,
  cloneCarPositions,
  cloneCarRotations,
} from '@/assets/helpers/positions';

export class CanvasHandler {
  private readonly renderer: WebGLRenderer;

  private readonly scene: Scene;

  private readonly camera: PerspectiveCamera;

  private readonly frameHandler: FrameHandler;

  private readonly resizeHandler: () => void;

  private currentSlideIndex: number = 0;

  /// elements

  private car: Car | null = null;
  private roadPlane: RoadPlane | null = null;
  private tunnel: Tunnel | null = null;
  private nightSky: NightSky | null = null;
  private terrainPlane: TerrainPlane | null = null;
  private lights: DirectionalLight[] = [];

  public constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
    });
    this.scene = new Scene();

    const color = 0x471f53;
    const near = 8; // расстояние, с которого начинается туман
    const far = 20; // расстояние, на котором туман достигает максимальной плотности
    this.scene.fog = new Fog(color, near, far);

    this.camera = new PerspectiveCamera(45, 1, 0.05, 150);
    this.camera.position.set(0, 0.5, 84);

    //  освещение
    const mainLight = new DirectionalLight(0xffffff, 8);
    mainLight.position.set(-0.4, 6.3, 4);
    const mainLight2 = new DirectionalLight(0xffffff, 8);
    mainLight2.position.set(0.4, 1.3, 4);

    this.scene.add(mainLight, mainLight2);
    this.lights.push(mainLight, mainLight2);

    this.createShapes();

    // ресайз
    this.handleResize();
    this.resizeHandler = () => this.handleResize();
    window.addEventListener('resize', this.resizeHandler);

    // анимация
    this.frameHandler = new FrameHandler(() => this.handleFrame());
    this.frameHandler.start();
  }

  public dispose() {
    this.frameHandler.stop();

    if (this.scene.background instanceof Texture) {
      this.scene.background.dispose();
    }

    this.lights.forEach((light) => {
      this.scene.remove(light);
      light.dispose();
    });

    this.car?.dispose();
    this.roadPlane?.dispose();
    this.tunnel?.dispose();
    this.nightSky?.dispose();
    this.terrainPlane?.dispose();

    this.scene.clear();
    this.renderer.dispose();

    window.removeEventListener('resize', this.resizeHandler);
  }

  public createShapes() {
    this.car = new Car();
    this.roadPlane = new RoadPlane();
    this.tunnel = new Tunnel();
    this.nightSky = new NightSky();

    this.terrainPlane = new TerrainPlane();

    this.scene.add(
      this.roadPlane.getGroup(),
      this.tunnel.getGroup(),
      this.nightSky.getGroup(),
      this.terrainPlane.getGroup(),
    );

    const checkModelLoaded = setInterval(() => {
      const carMesh = this.car?.getMesh('car');
      const policeMesh = this.car?.getMesh('police');

      if (carMesh) {
        this.scene.add(carMesh);
      }

      if (policeMesh) {
        this.scene.add(policeMesh);

        this.car?.addPoliceClones(3, cloneCarPositions, cloneCarRotations, this.scene);
      }

      if (carMesh && policeMesh) {
        clearInterval(checkModelLoaded);
      }
    }, 100);
  }

  public updateSlide(slideIndex: number) {
    if (slideIndex < 0 || slideIndex >= cameraPosition.length) {
      console.error(`Слайд с индексом ${slideIndex} не существует`);
      return;
    }

    const direction = slideIndex > this.currentSlideIndex ? 'next' : 'prev';
    this.currentSlideIndex = slideIndex;
    const multiplier = direction === 'next' ? 1 : 0.3;

    gsap.to(this.camera.position, {
      x: cameraPosition[slideIndex][0],
      y: cameraPosition[slideIndex][1],
      z: cameraPosition[slideIndex][2],
      duration: cameraPosition[slideIndex][3] * multiplier,
      delay: cameraPosition[slideIndex][4] * multiplier,
      ease: cameraPosition[slideIndex][5],
      onComplete: () => {},
    });

    gsap.to(this.camera.rotation, {
      y: cameraRotation[slideIndex][0],
      duration: cameraRotation[slideIndex][1] * multiplier,
      delay: cameraRotation[slideIndex][2] * multiplier,
      ease: cameraRotation[slideIndex][3],
      onComplete: () => {},
    });

    if (this.car) {
      this.car.moveTo(slideIndex, multiplier);
    }

    if (this.nightSky) {
      this.nightSky.moveTo(slideIndex, multiplier);
    }
  }

  private handleFrame() {
    if (document.hidden) return;

    // текстуры едут по туннелю
    const time = performance.now(); // Получаем текущее время
    this.tunnel?.update(time);

    // Рендерим сцену
    this.renderer.render(this.scene, this.camera);
  }

  private handleResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpi = window.devicePixelRatio;

    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    this.canvas.width = width * dpi;
    this.canvas.height = height * dpi;

    this.renderer.setSize(width, height, false);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
