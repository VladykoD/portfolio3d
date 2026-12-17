import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import GUI from 'lil-gui';
import gsap from 'gsap';
import { PURPLE } from '@/assets/helpers/variables';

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

  readonly tune = {
    x: 0,
    y: -0.4,
    z: -23.6,
    width: 120,
    height: 3.2,
    deep: PURPLE,
    sky: '#471F53',
    density: 0.85,
    wisp: 0.45,
    fade: 0.72,
    speed: 0.05,
    scale: 3.2,
  };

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
      vertexShader: /* glsl */ `
        varying vec2 vUv;

        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uCover;
        uniform float uDensity;
        uniform float uWisp;
        uniform float uFade;
        uniform float uSpeed;
        uniform float uScale;
        uniform vec3 uDeep;
        uniform vec3 uSky;

        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 p = vec2(vUv.x * uScale, vUv.y * 1.6);
          p.x += uTime * uSpeed;
          p.y -= uTime * uSpeed;
          float smoke = fbm(p);

          float rise = 1.0 - smoothstep(0.05, uFade, vUv.y);
          float side = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          float alpha = rise * side * (uDensity + uWisp * smoothstep(0.35, 0.8, smoke)) * uCover;

          vec3 col = mix(uDeep, uSky, smoothstep(0.0, uFade, vUv.y));
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
    });

    this.mesh = new Mesh(new PlaneGeometry(1, 1), this.material);
    this.mesh.renderOrder = 2;
    this.group.add(this.mesh);
    this.applyMesh();
    this.group.visible = false;
  }

  public setPreview(on: boolean) {
    this.preview = on;
    this.applyCover(0.4);
  }

  public setSlide(index: number, multiplier: number) {
    this.slide = index;
    this.applyCover(0.8 * multiplier);
  }

  public mountDebug(gui: GUI, fog: { color: Color; near: number; far: number }) {
    const folder = gui.addFolder('дым');
    const apply = () => this.applyTune();
    const fogColor = { color: `#${fog.color.getHexString()}` };
    folder.add(this.tune, 'x', -40, 40, 0.1).onChange(apply);
    folder.add(this.tune, 'y', -8, 12, 0.1).onChange(apply);
    folder.add(this.tune, 'z', -80, 0, 0.1).onChange(apply);
    folder.add(this.tune, 'width', 10, 220, 1).name('ширина').onChange(apply);
    folder.add(this.tune, 'height', 0.4, 24, 0.1).name('высота').onChange(apply);
    folder.addColor(this.tune, 'deep').name('низ').onChange(apply);
    folder.addColor(this.tune, 'sky').name('верх').onChange(apply);
    folder.add(this.tune, 'density', 0, 1, 0.01).name('плотность').onChange(apply);
    folder.add(this.tune, 'wisp', 0, 1, 0.01).name('шум').onChange(apply);
    folder.add(this.tune, 'fade', 0.05, 1, 0.01).name('подъём').onChange(apply);
    folder.add(this.tune, 'speed', 0, 0.4, 0.005).name('скорость').onChange(apply);
    folder.add(this.tune, 'scale', 0.4, 12, 0.1).name('масштаб шума').onChange(apply);
    folder.addColor(fogColor, 'color').name('Fog').onChange((hex: string) => fog.color.set(hex));
    folder.add(fog, 'near', 0, 80, 0.1).name('near');
    folder.add(fog, 'far', 1, 160, 0.1).name('far');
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
    if (this.preview || this.slide >= 5) {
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
    const shown = this.preview || this.slide >= 5;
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
