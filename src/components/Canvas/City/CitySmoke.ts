import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import GUI from 'lil-gui';
import { createDefaultSmokeTune, SmokeTune } from './smokeConfig';
import { FogTarget, mountSmokeDebug } from './smokeDebug';
import { SMOKE_FRAGMENT_SHADER, SMOKE_VERTEX_SHADER } from './smokeShaders';

// Узкая полоса на дальнем крае дороги. Шум стирает прямую границу земли и неба.
export class CitySmoke {
  private group: Group | null = null;

  private mesh: Mesh | null = null;

  private material: ShaderMaterial | null = null;

  readonly tune: SmokeTune = createDefaultSmokeTune();

  constructor() {
    this.group = new Group();

    this.material = new ShaderMaterial({
      uniforms: {
        uDensity: { value: this.tune.density },
        uWisp: { value: this.tune.wisp },
        uFade: { value: this.tune.fade },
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
  }

  public mountDebug(gui: GUI, fog: FogTarget) {
    mountSmokeDebug(gui, this.tune, fog, () => this.applyMesh());
  }

  public getGroup(): Group {
    return this.group!;
  }

  public dispose() {
    if (!this.group || !this.material) return;

    this.mesh?.geometry.dispose();
    this.material.dispose();
    this.material = null;
    this.mesh = null;
    this.group = null;
  }

  private applyMesh() {
    if (!this.mesh || !this.material) return;
    this.mesh.position.set(this.tune.x, this.tune.y, this.tune.z);
    this.mesh.scale.set(this.tune.width, this.tune.height, 1);
    this.material.uniforms.uDensity.value = this.tune.density;
    this.material.uniforms.uWisp.value = this.tune.wisp;
    this.material.uniforms.uFade.value = this.tune.fade;
    this.material.uniforms.uScale.value = this.tune.scale;
    this.material.uniforms.uDeep.value.set(this.tune.deep);
    this.material.uniforms.uSky.value.set(this.tune.sky);
  }
}
