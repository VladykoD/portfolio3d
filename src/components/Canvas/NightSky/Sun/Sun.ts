import { Color, Group, Mesh, PerspectiveCamera, PlaneGeometry, ShaderMaterial } from 'three';
import {
  SUN_CONFIG,
  SUN_DISC_FRAGMENT_SHADER,
  SUN_SMOKE_FRAGMENT_SHADER,
  SUN_VERTEX_SHADER,
} from './shaders';

// Диск за городом. Полосы как на рефе: один шаг, одна толщина, нижняя половина.
export class Sun {
  private group: Group | null = null;

  private material: ShaderMaterial | null = null;

  private smokeMaterial: ShaderMaterial | null = null;

  constructor() {
    this.group = new Group();
    this.group.position.set(...SUN_CONFIG.position);

    this.material = new ShaderMaterial({
      uniforms: {
        uRadius: { value: SUN_CONFIG.radius },
        uColorTop: { value: new Color(SUN_CONFIG.discColors.top) },
        uColorMid: { value: new Color(SUN_CONFIG.discColors.mid) },
        uColorBot: { value: new Color(SUN_CONFIG.discColors.bot) },
      },
      vertexShader: SUN_VERTEX_SHADER,
      fragmentShader: SUN_DISC_FRAGMENT_SHADER,
    });

    const discDiameter = SUN_CONFIG.radius * 2;
    const mesh = new Mesh(new PlaneGeometry(discDiameter, discDiameter), this.material);
    this.group.add(mesh, this.createSmoke());
  }

  private createSmoke(): Mesh {
    this.smokeMaterial = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uRadius: { value: SUN_CONFIG.radius },
        uHot: { value: new Color(SUN_CONFIG.smokeColors.hot) },
        uDeep: { value: new Color(SUN_CONFIG.smokeColors.deep) },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: SUN_VERTEX_SHADER,
      fragmentShader: SUN_SMOKE_FRAGMENT_SHADER,
    });

    const smokeSize = SUN_CONFIG.radius * SUN_CONFIG.smokeScale;
    const smoke = new Mesh(new PlaneGeometry(smokeSize, smokeSize), this.smokeMaterial);
    smoke.position.z = SUN_CONFIG.smokeZOffset;
    return smoke;
  }

  public update(_delta: number, _camera: PerspectiveCamera, _viewHeight: number) {}

  public getGroup(): Group {
    return this.group!;
  }

  public dispose() {
    if (!this.group) return;

    this.group.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      child.geometry.dispose();
    });
    this.material?.dispose();
    this.smokeMaterial?.dispose();
    this.material = null;
    this.smokeMaterial = null;
    this.group = null;
  }
}
