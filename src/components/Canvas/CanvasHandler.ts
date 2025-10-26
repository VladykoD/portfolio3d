import { DirectionalLight, PerspectiveCamera, Scene, Texture, WebGLRenderer } from 'three';
import { FrameHandler } from '@/assets/helpers/FrameHandler';

import { Car } from '@/components/Canvas/Car';
import { RoadPlane } from '@/components/Canvas/Road';
import { Tunnel } from '@/components/Canvas/Tunnel';
import { NightSky } from '@/components/Canvas/NightSky';
import { TerrainPlane } from '@/components/Canvas/Mountains';
import gsap from 'gsap';
import {
  cameraPosition,
  cameraRotation,
  cloneCarPositions,
  cloneCarRotations,
} from '@/assets/helpers/positions';

// @ts-ignore
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
// @ts-ignore
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
// @ts-ignore
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass';
// @ts-ignore
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader';
// @ts-ignore
import { RGBShiftShader } from 'three/examples/jsm/shaders/RGBShiftShader';
// @ts-ignore
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass';
// @ts-ignore
import { FilmPass } from 'three/examples/jsm/postprocessing/FilmPass';

export class CanvasHandler {
  private readonly renderer: WebGLRenderer;

  private readonly scene: Scene;

  private readonly camera: PerspectiveCamera;

  private readonly frameHandler: FrameHandler;

  private readonly resizeHandler: () => void;

  private currentSlideIndex: number = 0;

  public sizes: number[] = [1440, 800];

  public effectComposer: EffectComposer;
  public renderPass: RenderPass;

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
    /*
    const color = 0x471f53;
    const near = 8; // расстояние, с которого начинается туман
    const far = 20; // расстояние, на котором туман достигает максимальной плотности
    this.scene.fog = new Fog(color, near, far);
*/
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

    this.postProcessing();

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
    this.effectComposer.dispose();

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
      onStart: () => {
        if (this.car) {
          if (slideIndex < 5) {
            this.car.hideClones();
          } else {
            this.car.showClones();
          }
        }
      },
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

  private postProcessing() {
    this.effectComposer = new EffectComposer(this.renderer);
    this.effectComposer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.effectComposer.setSize(this.sizes[0], this.sizes[1]);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.effectComposer.addPass(this.renderPass);

    // bloom
    /*
    const unrealBloomPass = new UnrealBloomPass();
    unrealBloomPass.strength = 0.1;
    unrealBloomPass.radius = 0.2;
    unrealBloomPass.threshold = 0.2;
    this.effectComposer.addPass(unrealBloomPass);

     */

    const pixelSize = 2;
    // пиксели
    const renderPixelatedPass = new RenderPixelatedPass(pixelSize, this.scene, this.camera);

    renderPixelatedPass.normalEdgeStrength = 0;
    renderPixelatedPass.depthEdgeStrength = 0;
    this.effectComposer.addPass(renderPixelatedPass);

    // троение картинки, сдвиг rgb
    const RGBShiftPass = new ShaderPass(RGBShiftShader);
    RGBShiftPass.uniforms['amount'].value = 0.00215;
    this.effectComposer.addPass(RGBShiftPass);

    // шум пикселей
    const filmPass = new FilmPass(0.6, 0.8, 256, false);
    this.effectComposer.addPass(filmPass);

    // правка цвета с rgb, должен быть последним
    const gammaCorrectionPass = new ShaderPass(GammaCorrectionShader);
    this.effectComposer.addPass(gammaCorrectionPass);
  }

  private handleFrame() {
    if (document.hidden) return;

    // текстуры едут по туннелю
    const time = performance.now(); // Получаем текущее время
    this.tunnel?.update(time);

    // Рендерим сцену
    // this.renderer.render(this.scene, this.camera);

    this.effectComposer.render();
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

    this.effectComposer.setSize(width, height);
    this.effectComposer.setPixelRatio(Math.min(dpi, 2));

    this.sizes = [width, height];

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
