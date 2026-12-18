import { BackSide, Color, Group, Mesh, ShaderMaterial, SphereGeometry, Vector2 } from 'three';
import GUI from 'lil-gui';
import { TextureLoad } from '@/components/Preloader/TextureLoad';
import {
  createDefaultSkyBackdropTune,
  SKY_BACKDROP_STOP,
  SKY_STARS_TEXTURE,
  SkyBackdropTune,
} from './skyBackdropConfig';
import { mountSkyBackdropDebug } from './skyBackdropDebug';
import { SKY_BACKDROP_FRAGMENT_SHADER, SKY_BACKDROP_VERTEX_SHADER } from './shaders';

// Сфера вокруг сцены. Камера внутри, грани смотрят внутрь.
export class SkyBackdrop {
  private group: Group | null = null;

  private mesh: Mesh | null = null;

  private material: ShaderMaterial | null = null;

  readonly tune: SkyBackdropTune = createDefaultSkyBackdropTune();

  constructor() {
    this.group = new Group();

    const stars = TextureLoad.loadTexture(SKY_STARS_TEXTURE);
    this.material = new ShaderMaterial({
      uniforms: {
        uStars: { value: stars },
        uStarRepeat: { value: new Vector2(1, 1) },
        uTop: { value: new Color(this.tune.top) },
        uBot: { value: new Color(this.tune.bottom) },
        uStop: { value: SKY_BACKDROP_STOP },
      },
      vertexShader: SKY_BACKDROP_VERTEX_SHADER,
      fragmentShader: SKY_BACKDROP_FRAGMENT_SHADER,
      side: BackSide,
      fog: false,
      toneMapped: false,
      depthWrite: false,
    });

    this.mesh = new Mesh(new SphereGeometry(1, 48, 32), this.material);
    this.mesh.renderOrder = -1;
    this.group.add(this.mesh);
    this.applyTune();
  }

  public mountDebug(gui: GUI) {
    mountSkyBackdropDebug(gui, this.tune, () => this.applyTune());
  }

  public getGroup(): Group {
    return this.group!;
  }

  public dispose() {
    if (!this.group || !this.material || !this.mesh) return;

    this.mesh.geometry.dispose();
    this.material.dispose();
    this.material = null;
    this.mesh = null;
    this.group = null;
  }

  private applyTune() {
    if (!this.mesh || !this.material) return;

    this.mesh.position.set(this.tune.x, this.tune.y, this.tune.z);
    this.mesh.scale.setScalar(this.tune.radius);
    (this.material.uniforms.uTop.value as Color).set(this.tune.top);
    (this.material.uniforms.uBot.value as Color).set(this.tune.bottom);

    const tile = Math.max(this.tune.starTile, 0.01);
    (this.material.uniforms.uStarRepeat.value as Vector2).set(
      (this.tune.radius * 2) / tile,
      this.tune.radius / tile,
    );
  }
}
