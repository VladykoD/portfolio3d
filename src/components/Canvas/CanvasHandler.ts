import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Light,
  PerspectiveCamera,
  Scene,
  Texture,
  Vector2,
  WebGLRenderer,
} from 'three';
import GUI from 'lil-gui';
import gsap from 'gsap';
import { FrameHandler } from '@/assets/helpers/FrameHandler';
import {
  cameraPosition,
  cameraRotation,
  cloneCarPositions,
  cloneCarRotations,
} from '@/assets/helpers/positions';
import { Car } from '@/components/Canvas/Car/Car';
import { Road } from '@/components/Canvas/Road/Road';
import { NightSky } from '@/components/Canvas/NightSky/NightSky';
import { Sun } from '@/components/Canvas/NightSky/Sun/Sun';
import { City } from '@/components/Canvas/City/City';
import { CitySmoke } from '@/components/Canvas/City/CitySmoke';
import { Mountains } from '@/components/Canvas/Mountains/Mountains';
import { SkyBackdrop } from '@/components/Canvas/SkyBackdrop/SkyBackdrop';
import { TextureLoad } from '@/components/Preloader/TextureLoad';
import { LoadProgress } from '@/components/Preloader/LoadProgress';
import {
  AMBIENT_LIGHT,
  CAMERA_CONFIG,
  CLONE_CAR_COUNT,
  CLONE_VISIBLE_FROM_SLIDE,
  DEFAULT_VIEWPORT_SIZES,
  FOG_CONFIG,
  HEMISPHERE_LIGHT,
  MAIN_LIGHTS,
  MAX_PIXEL_RATIO,
  RENDERER_CONFIG,
  REVEAL_CONFIG,
  SLIDE_DURATION_MULTIPLIER,
} from './config';
import { mountLightDebug, mountSceneDebug } from './debugGui';
import { createPostProcessing } from './postProcessing';

// @ts-ignore
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
// @ts-ignore
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
// @ts-ignore
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass';

export class CanvasHandler {
  private readonly renderer: WebGLRenderer;

  private readonly scene: Scene;

  private readonly camera: PerspectiveCamera;

  private readonly frameHandler: FrameHandler;

  private readonly resizeHandler: () => void;

  private readonly onVisibility: () => void;

  private unsubscribeProgress: (() => void) | null = null;

  private currentSlideIndex = 0;

  private pendingSlide: number | null = null;

  private ready = false;

  private disposed = false;

  private revealPass: ShaderPass | null = null;

  private revealTween: gsap.core.Tween | null = null;

  private revealTime = 0;

  private renderedFrames = 0;

  private readonly reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  public sizes: number[] = [...DEFAULT_VIEWPORT_SIZES];

  public effectComposer: EffectComposer | null = null;

  public renderPass: RenderPass | null = null;

  private car: Car | null = null;

  private road: Road | null = null;

  private nightSky: NightSky | null = null;

  private sun: Sun | null = null;

  private skyBackdrop: SkyBackdrop | null = null;

  private citySmoke: CitySmoke | null = null;

  private sceneGui: GUI | null = null;

  private mountains: Mountains | null = null;

  private city: City | null = null;

  private lights: Light[] = [];

  public constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onReady?: () => void,
    private readonly onProgress?: (progress: number) => void,
  ) {
    this.initProgressTracking();

    this.renderer = new WebGLRenderer({ canvas, alpha: true });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = RENDERER_CONFIG.toneMappingExposure;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(
      CAMERA_CONFIG.fov,
      CAMERA_CONFIG.aspect,
      CAMERA_CONFIG.near,
      CAMERA_CONFIG.far,
    );
    this.camera.position.set(...CAMERA_CONFIG.initialPosition);

    this.initLights();
    this.handleResize();

    this.resizeHandler = () => this.handleResize();
    window.addEventListener('resize', this.resizeHandler);

    this.onVisibility = () => this.handleVisibilityChange();
    document.addEventListener('visibilitychange', this.onVisibility);

    this.frameHandler = new FrameHandler((delta) => this.handleFrame(delta));
    void this.createShapes();
  }

  private initProgressTracking() {
    LoadProgress.attach();
    this.unsubscribeProgress = LoadProgress.subscribe((progress) => this.onProgress?.(progress));
  }

  private initLights() {
    const hemiLight = new HemisphereLight(
      HEMISPHERE_LIGHT.skyColor,
      HEMISPHERE_LIGHT.groundColor,
      HEMISPHERE_LIGHT.intensity,
    );
    hemiLight.name = HEMISPHERE_LIGHT.name;
    hemiLight.visible = HEMISPHERE_LIGHT.visible;
    this.scene.add(hemiLight);
    this.lights.push(hemiLight);

    const ambientLight = new AmbientLight(AMBIENT_LIGHT.color, AMBIENT_LIGHT.intensity);
    ambientLight.name = AMBIENT_LIGHT.name;
    ambientLight.visible = AMBIENT_LIGHT.visible;
    this.scene.add(ambientLight);
    this.lights.push(ambientLight);

    for (const lightConfig of MAIN_LIGHTS) {
      const light = new DirectionalLight(lightConfig.color, lightConfig.intensity);
      light.name = lightConfig.name;
      light.visible = lightConfig.visible;
      const [x, y, z] = lightConfig.position;
      light.position.set(x, y, z);
      this.scene.add(light);
      this.lights.push(light);
    }
  }

  private handleVisibilityChange() {
    if (this.disposed || !this.ready) return;
    if (document.hidden) this.frameHandler.stop();
    else this.frameHandler.start();
  }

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

    this.sceneGui?.destroy();
    this.sceneGui = null;
    this.scene.fog = null;

    this.car?.dispose();
    this.road?.dispose();
    this.nightSky?.dispose();
    this.sun?.dispose();
    this.skyBackdrop?.dispose();
    this.citySmoke?.dispose();
    this.mountains?.dispose();
    this.city?.dispose();

    this.scene.clear();
    this.effectComposer?.dispose();
    TextureLoad.clearCache();
    this.renderer.dispose();
  }

  public async createShapes() {
    this.car = new Car();
    this.road = new Road();
    this.nightSky = new NightSky();
    this.sun = new Sun();
    this.skyBackdrop = new SkyBackdrop();
    this.citySmoke = new CitySmoke();
    this.mountains = new Mountains();
    this.city = new City();

    this.scene.add(
      this.road.getGroup(),
      this.nightSky.getGroup(),
      this.mountains.getGroup(),
      this.skyBackdrop.getGroup(),
      this.sun.getGroup(),
      this.citySmoke.getGroup(),
      this.city.getGroup(),
    );
    this.scene.fog = new Fog(FOG_CONFIG.color, FOG_CONFIG.near, FOG_CONFIG.far);
    this.sceneGui = this.mountDebug();

    await Promise.all([this.car.load(), TextureLoad.whenReady()]);
    if (this.disposed) return;

    this.mountLoadedCars();
    mountLightDebug(this.sceneGui, this.scene, this.car.getChases());

    const pipeline = createPostProcessing(
      this.renderer,
      this.scene,
      this.camera,
      this.reducedMotion,
    );
    this.effectComposer = pipeline.effectComposer;
    this.renderPass = pipeline.renderPass;
    this.revealPass = pipeline.revealPass;

    this.handleResize();
    this.ready = true;
    this.applySlide(this.pendingSlide ?? 0);
    this.pendingSlide = null;

    if (!document.hidden) this.frameHandler.start();

    // Ждём пару отрисованных кадров, чтобы шейдеры скомпилировались до раскрытия.
    void this.waitForFrames(REVEAL_CONFIG.warmupFrames).then(() => {
      if (this.disposed) return;
      this.onProgress?.(1);
      this.onReady?.();
    });
  }

  private mountLoadedCars() {
    if (!this.car) return;
    const carMesh = this.car.getMesh('car');
    const policeMesh = this.car.getMesh('police');

    if (carMesh) this.scene.add(carMesh);
    if (policeMesh) {
      this.scene.add(policeMesh);
      this.car.addPoliceClones(CLONE_CAR_COUNT, cloneCarPositions, cloneCarRotations, this.scene);
    }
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
      this.revealReducedMotion(onComplete, onStarted);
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
      duration: REVEAL_CONFIG.durationSec,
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

  private revealReducedMotion(onComplete?: () => void, onStarted?: () => void) {
    if (this.revealPass) this.revealPass.enabled = false;
    onStarted?.();
    // Глобальный CSS отключает transition при reduced motion, поэтому анимируем через gsap.
    gsap.fromTo(
      this.renderer.domElement,
      { opacity: 0 },
      {
        opacity: 1,
        duration: REVEAL_CONFIG.reducedMotionDurationSec,
        ease: 'power1.out',
        onComplete: () => {
          gsap.set(this.renderer.domElement, { clearProps: 'opacity' });
          onComplete?.();
        },
      },
    );
  }

  private mountDebug(): GUI | null {
    const gui = mountSceneDebug({
      camera: this.camera,
      getSlideIndex: () => this.currentSlideIndex,
      goToSlide: (slideIndex) => this.updateSlide(slideIndex),
      getVector: () => this.car?.getMesh('car') ?? null,
      getPrecinct: () => this.car?.getMesh('police') ?? null,
      getClones: () => this.car?.getPoliceClones() ?? [],
      getDrones: () => this.nightSky?.getSlidePlacements() ?? [],
    });
    if (gui) {
      this.nightSky?.mountDebug(gui, () => this.currentSlideIndex);
      this.skyBackdrop?.mountDebug(gui);
      if (this.scene.fog instanceof Fog) {
        this.citySmoke?.mountDebug(gui, this.scene.fog);
      }
    }
    return gui;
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
    const multiplier = SLIDE_DURATION_MULTIPLIER[direction];

    this.animateCamera(slideIndex, multiplier);
    this.car?.moveTo(slideIndex, multiplier);
    this.nightSky?.moveTo(slideIndex, multiplier);
  }

  private animateCamera(slideIndex: number, multiplier: number) {
    const [x, y, z, posDuration, posDelay, posEase] = cameraPosition[slideIndex];
    const [rotX, rotY, rotDuration, rotDelay, rotEase] = cameraRotation[slideIndex];

    gsap.killTweensOf(this.camera.position);
    gsap.to(this.camera.position, {
      x,
      y,
      z,
      duration: posDuration * multiplier,
      delay: posDelay * multiplier,
      ease: posEase,
      onStart: () => {
        if (slideIndex < CLONE_VISIBLE_FROM_SLIDE) this.car?.hideClones();
        else this.car?.showClones();
      },
    });

    gsap.killTweensOf(this.camera.rotation);
    gsap.to(this.camera.rotation, {
      x: rotX,
      y: rotY,
      duration: rotDuration * multiplier,
      delay: rotDelay * multiplier,
      ease: rotEase,
    });
  }

  private handleFrame(delta: number) {
    if (this.disposed || !this.effectComposer) return;

    this.nightSky?.update(delta, this.camera, this.sizes[1], this.car?.getMesh('car') ?? null);
    this.sun?.update(delta, this.camera, this.sizes[1]);
    this.car?.update(delta);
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
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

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
