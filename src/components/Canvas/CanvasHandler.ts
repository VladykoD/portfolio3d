import {
  DirectionalLight,
  PerspectiveCamera,
  Scene,
  Texture,
  Vector2,
  WebGLRenderer,
} from 'three';
import { FrameHandler } from '@/assets/helpers/FrameHandler';

import { Car } from '@/components/Canvas/Car';
import { RoadPlane } from '@/components/Canvas/Road';
import { NightSky } from '@/components/Canvas/NightSky';
import { TerrainPlane } from '@/components/Canvas/Mountains';
import { TextureLoad } from '@/components/Canvas/TextureLoad';
import { LoadProgress } from '@/components/Canvas/LoadProgress';
import { RevealShader } from '@/components/Canvas/RevealShader';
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
import { FilmPass } from 'three/examples/jsm/postprocessing/FilmPass';
// @ts-ignore
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';

export class CanvasHandler {
  private readonly renderer: WebGLRenderer;

  private readonly scene: Scene;

  private readonly camera: PerspectiveCamera;

  private readonly frameHandler: FrameHandler;

  private readonly resizeHandler: () => void;

  private readonly onVisibility: () => void;

  private currentSlideIndex: number = 0;

  private pendingSlide: number | null = null;

  private ready = false;

  private disposed = false;

  private revealPass: ShaderPass | null = null;

  private revealTween: gsap.core.Tween | null = null;

  private revealTime = 0;

  private renderedFrames = 0;

  private readonly reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  public sizes: number[] = [1440, 800];

  public effectComposer: EffectComposer | null = null;

  public renderPass: RenderPass | null = null;

  private car: Car | null = null;

  private roadPlane: RoadPlane | null = null;

  private nightSky: NightSky | null = null;

  private terrainPlane: TerrainPlane | null = null;

  private lights: DirectionalLight[] = [];

  public constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onReady?: () => void,
    private readonly onProgress?: (progress: number) => void,
  ) {
    LoadProgress.attach();
    LoadProgress.trackImage('/img/stars3.svg');
    LoadProgress.trackImage('/img/bg.svg');
    this.unsubscribeProgress = LoadProgress.subscribe((progress) => this.onProgress?.(progress));

    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
    });
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(45, 1, 0.05, 150);
    this.camera.position.set(0, 0.5, 84);

    const mainLight = new DirectionalLight(0xffffff, 8);
    mainLight.position.set(-0.4, 6.3, 4);
    const mainLight2 = new DirectionalLight(0xffffff, 8);
    mainLight2.position.set(0.4, 1.3, 4);

    this.scene.add(mainLight, mainLight2);
    this.lights.push(mainLight, mainLight2);

    this.handleResize();
    this.resizeHandler = () => this.handleResize();
    window.addEventListener('resize', this.resizeHandler);

    this.onVisibility = () => {
      if (this.disposed || !this.ready) return;

      if (document.hidden) this.frameHandler.stop();
      else this.frameHandler.start();
    };
    document.addEventListener('visibilitychange', this.onVisibility);

    this.frameHandler = new FrameHandler((delta) => this.handleFrame(delta));
    void this.createShapes();
  }

  private unsubscribeProgress: (() => void) | null = null;

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;

    this.frameHandler.stop();
    this.unsubscribeProgress?.();
    this.unsubscribeProgress = null;
    this.revealTween?.kill();
    this.revealTween = null;
    window.removeEventListener('resize', this.resizeHandler);
    document.removeEventListener('visibilitychange', this.onVisibility);

    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.camera.rotation);

    if (this.scene.background instanceof Texture) {
      this.scene.background.dispose();
    }

    this.lights.forEach((light) => {
      this.scene.remove(light);
      light.dispose();
    });

    this.car?.dispose();
    this.roadPlane?.dispose();
    this.nightSky?.dispose();
    this.terrainPlane?.dispose();

    this.scene.clear();
    this.effectComposer?.dispose();
    TextureLoad.clearCache();
    this.renderer.dispose();
  }

  public async createShapes() {
    this.car = new Car();
    this.roadPlane = new RoadPlane();
    this.nightSky = new NightSky();
    this.terrainPlane = new TerrainPlane();

    this.scene.add(
      this.roadPlane.getGroup(),
      this.nightSky.getGroup(),
      this.terrainPlane.getGroup(),
    );

    await Promise.all([this.car.load(), TextureLoad.whenReady()]);
    if (this.disposed) return;

    const carMesh = this.car.getMesh('car');
    const policeMesh = this.car.getMesh('police');

    if (carMesh) this.scene.add(carMesh);

    if (policeMesh) {
      this.scene.add(policeMesh);
      this.car.addPoliceClones(3, cloneCarPositions, cloneCarRotations, this.scene);
    }

    this.car.mountDebug();

    this.postProcessing();
    this.handleResize();
    this.ready = true;
    this.applySlide(this.pendingSlide ?? 0);
    this.pendingSlide = null;

    if (!document.hidden) this.frameHandler.start();

    // Ждём пару отрисованных кадров, чтобы шейдеры скомпилировались до раскрытия.
    this.waitForFrames(2).then(() => {
      if (this.disposed) return;
      this.onProgress?.(1);
      this.onReady?.();
    });
  }

  private waitForFrames(count: number): Promise<void> {
    const target = this.renderedFrames + count;

    return new Promise((resolve) => {
      const check = () => {
        if (this.disposed || this.renderedFrames >= target || document.hidden) resolve();
        else requestAnimationFrame(check);
      };
      check();
    });
  }

  /**
   * Запускает раскрытие сцены.
   * onStarted вызывается после первого отрисованного кадра раскрытия (uProgress = 0,
   * фон #01010E и центральная линия) — в этот момент DOM-полосу загрузки можно убрать без мигания.
   */
  public reveal(onComplete?: () => void, onStarted?: () => void) {
    if (this.disposed || !this.revealPass) {
      onStarted?.();
      onComplete?.();
      return;
    }

    this.revealTween?.kill();

    if (this.reducedMotion) {
      // Без движения: просто проявляем сцену.
      this.revealPass.enabled = false;
      onStarted?.();
      // Глобальный CSS отключает transition при reduced motion, поэтому анимируем через gsap.
      gsap.fromTo(
        this.renderer.domElement,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.6,
          ease: 'power1.out',
          onComplete: () => {
            gsap.set(this.renderer.domElement, { clearProps: 'opacity' });
            onComplete?.();
          },
        },
      );
      return;
    }

    const uniforms = this.revealPass.uniforms;
    uniforms['uProgress'].value = 0;
    this.revealPass.enabled = true;
    // Первый кадр с центральной линией рисуем до старта анимации,
    // затем сообщаем, что DOM-оверлей можно снять.
    const startFrame = this.renderedFrames + 1;
    const waitStart = () => {
      if (this.disposed) return;
      if (this.renderedFrames >= startFrame) {
        onStarted?.();
        this.revealTween?.play();
        return;
      }
      requestAnimationFrame(waitStart);
    };
    requestAnimationFrame(waitStart);

    this.revealTween = gsap.to(uniforms['uProgress'], {
      value: 1,
      duration: 2.4,
      ease: 'none',
      paused: true,
      onComplete: () => {
        uniforms['uProgress'].value = 1;
        if (this.revealPass) this.revealPass.enabled = false;
        this.revealTween = null;
        onComplete?.();
      },
    });
  }

  public updateSlide(slideIndex: number) {
    if (!this.ready) {
      this.pendingSlide = slideIndex;
      return;
    }

    this.applySlide(slideIndex);
  }

  private applySlide(slideIndex: number) {
    if (slideIndex < 0 || slideIndex >= cameraPosition.length) {
      console.error(`Слайд с индексом ${slideIndex} не существует`);
      return;
    }

    const direction = slideIndex > this.currentSlideIndex ? 'next' : 'prev';
    this.currentSlideIndex = slideIndex;
    const multiplier = direction === 'next' ? 1 : 0.3;

    gsap.killTweensOf(this.camera.position);
    gsap.to(this.camera.position, {
      x: cameraPosition[slideIndex][0],
      y: cameraPosition[slideIndex][1],
      z: cameraPosition[slideIndex][2],
      duration: cameraPosition[slideIndex][3] * multiplier,
      delay: cameraPosition[slideIndex][4] * multiplier,
      ease: cameraPosition[slideIndex][5],
      onStart: () => {
        if (slideIndex < 5) this.car?.hideClones();
        else this.car?.showClones();
      },
    });

    gsap.killTweensOf(this.camera.rotation);
    gsap.to(this.camera.rotation, {
      y: cameraRotation[slideIndex][0],
      duration: cameraRotation[slideIndex][1] * multiplier,
      delay: cameraRotation[slideIndex][2] * multiplier,
      ease: cameraRotation[slideIndex][3],
    });

    this.car?.moveTo(slideIndex, multiplier);
    this.nightSky?.moveTo(slideIndex, multiplier);
  }

  private postProcessing() {
    this.effectComposer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.effectComposer.addPass(this.renderPass);

    const unrealBloomPass = new UnrealBloomPass();
    unrealBloomPass.strength = 0.1;
    unrealBloomPass.radius = 0.2;
    unrealBloomPass.threshold = 0.2;
    this.effectComposer.addPass(unrealBloomPass);

    const RGBShiftPass = new ShaderPass(RGBShiftShader);
    RGBShiftPass.uniforms['amount'].value = 0.00215;
    this.effectComposer.addPass(RGBShiftPass);

    const filmPass = new FilmPass(0.6, 0.8, 256, false);
    this.effectComposer.addPass(filmPass);

    const gammaCorrectionPass = new ShaderPass(GammaCorrectionShader);
    this.effectComposer.addPass(gammaCorrectionPass);

    this.revealPass = new ShaderPass(RevealShader);
    this.effectComposer.addPass(this.revealPass);

    if (this.reducedMotion) this.revealPass.enabled = false;
  }

  private handleFrame(delta: number) {
    if (this.disposed || !this.effectComposer) return;

    this.nightSky?.update(delta, this.camera, this.sizes[1]);
    if (this.revealPass?.enabled) {
      this.revealTime += delta / 60;
      this.revealPass.uniforms['uTime'].value = this.revealTime;
    }

    this.effectComposer.render();
    this.renderedFrames += 1;
  }

  private handleResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);

    this.effectComposer?.setPixelRatio(pixelRatio);
    this.effectComposer?.setSize(width, height);

    if (this.revealPass) {
      (this.revealPass.uniforms['uResolution'].value as Vector2).set(
        width * pixelRatio,
        height * pixelRatio,
      );
    }

    this.sizes = [width, height];
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
