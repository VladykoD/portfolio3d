import { BufferGeometry, Group, Light, Material, Mesh, Texture } from 'three';
import gsap from 'gsap';
import { CAR_TEXTURE_KEYS } from './config';

export function releaseCarRoots(roots: Group[]): void {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();

  roots.forEach((root) => {
    gsap.killTweensOf(root.position);
    gsap.killTweensOf(root.rotation);
    root.traverse((child) => {
      if (child instanceof Light) child.dispose();
      if (!(child instanceof Mesh)) return;

      geometries.add(child.geometry);
      const list = Array.isArray(child.material) ? child.material : [child.material];
      list.forEach((material) => {
        materials.add(material);
        const record = material as Material & Record<string, unknown>;
        CAR_TEXTURE_KEYS.forEach((key) => {
          const value = record[key];
          if (value instanceof Texture) textures.add(value);
        });
      });
    });
  });

  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
}
