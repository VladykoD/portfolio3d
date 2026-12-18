import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import GUI from 'lil-gui';
import gsap from 'gsap';
import {
  createDefaultSmokeTune,
  SMOKE_PREVIEW_DURATION,
  SMOKE_SLIDE_DURATION,
  SMOKE_SLIDE_THRESHOLD,
  SmokeTune,
} from './smokeConfig';
import { FogTarget, mountSmokeDebug } from './smokeDebug';
import { SMOKE_FRAGMENT_SHADER, SMOKE_VERTEX_SHADER } from './smokeShaders';

// Узкая полоса на дальнем крае дороги. Шум стирает прямую границу земли и неба.
export class CitySmoke {
  private group: Group | null = null;

  private mesh: Mesh | null = null;

  private material: ShaderMaterial | null = null;

  private time = 0;

  private slide = 0;

  private preview = false;

  private readonly reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  readonly tune: SmokeTune = createDefaultSmokeTune();

  constructor() {
    this.group = new Group();

    this.material = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCover: { value: 0 },
        uDensity: { value: this.tune.density },
        uWisp: { value: this.tune.wisp },
        uFade: { value: this.tune.fade },
        uSpeed: { value: this.tune.speed },
        uScale: { value: this.tune.scale },
        uDeep: { value: new Color(this.tune.deep) },
        uSky: { value: new Color(this.tune.sky) },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: SMOKE_VERTEX_SHADER,
      fragmentShader: SMOKE_FRAGMENT_SHADER,
    });

    this.mesh = new Mesh(new PlaneGeometry(1, 1), this.material);
    this.mesh.renderOrder = 2;
    this.group.add(this.mesh);
    this.applyMesh();
    this.group.visible = false;
  }

  public setPreview(on: boolean) {
    this.preview = on;
    this.applyCover(SMOKE_PREVIEW_DURATION);
  }

  public setSlide(index: number, multiplier: number) {
    this.slide = index;
    this.applyCover(SMOKE_SLIDE_DURATION * multiplier);
  }

  public mountDebug(gui: GUI, fog: FogTarget) {
    mountSmokeDebug(gui, this.tune, fog, () => this.applyTune());
  }

  public update(delta: number) {
    if (!this.material || this.reducedMotion) return;
    this.time += delta / 60;
    this.material.uniforms.uTime.value = this.time;
  }

  public getGroup(): Group {
    return this.group!;
  }

  public dispose() {
    if (!this.group || !this.material) return;

    gsap.killTweensOf(this.material.uniforms.uCover);
    this.mesh?.geometry.dispose();
    this.material.dispose();
    this.material = null;
    this.mesh = null;
    this.group = null;
  }

  private applyTune() {
    this.applyMesh();
    if (this.preview || this.slide >= SMOKE_SLIDE_THRESHOLD) {
      if (!this.material || !this.group) return;
      gsap.killTweensOf(this.material.uniforms.uCover);
      this.material.uniforms.uCover.value = 1;
      this.group.visible = true;
    }
  }

  private applyMesh() {
    if (!this.mesh || !this.material) return;
    this.mesh.position.set(this.tune.x, this.tune.y, this.tune.z);
    this.mesh.scale.set(this.tune.width, this.tune.height, 1);
    this.material.uniforms.uDensity.value = this.tune.density;
    this.material.uniforms.uWisp.value = this.tune.wisp;
    this.material.uniforms.uFade.value = this.tune.fade;
    this.material.uniforms.uSpeed.value = this.tune.speed;
    this.material.uniforms.uScale.value = this.tune.scale;
    this.material.uniforms.uDeep.value.set(this.tune.deep);
    this.material.uniforms.uSky.value.set(this.tune.sky);
  }

  private applyCover(duration: number) {
    if (!this.material || !this.group) return;
    const shown = this.preview || this.slide >= SMOKE_SLIDE_THRESHOLD;
    const cover = this.material.uniforms.uCover;
    if (shown) this.group.visible = true;
    gsap.killTweensOf(cover);
    gsap.to(cover, {
      value: shown ? 1 : 0,
      duration,
      ease: 'linear',
      onComplete: () => {
        if (this.group && !shown) this.group.visible = false;
      },
    });
  }
}
