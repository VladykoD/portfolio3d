import { Light, Material, Mesh, Object3D, Texture } from 'three';

type GlowMaterial = Material & {
  emissiveIntensity: number;
  emissiveMap: Texture | null;
};

type Beam = Light;

export type CarChase = {
  root: Object3D;
  headlights: (on?: boolean, candela?: number) => void;
  roll: (metres: number) => void;
  scroll: (seconds: number, period?: number) => void;
  siren: (red: number, blue: number, candela?: number) => void;
};

function isGlow(material: Material): material is GlowMaterial {
  return 'emissiveIntensity' in material;
}

/** Bind one GLTFLoader scene. Intensities can be set independently per car. */
export function bindCar(scene: Object3D): CarChase {
  const root = scene.getObjectByName('Precinct') ?? scene.getObjectByName('Vector');
  if (!root) throw new Error('Expected a Precinct or Vector scene');

  const prefix = `${root.name}_`;
  const materials: Record<string, GlowMaterial> = {};
  const lights: Record<string, Beam> = {};
  const wheels: Object3D[] = [];

  root.traverse((node) => {
    const key = node.name.slice(prefix.length);
    if (node instanceof Light) lights[key] = node;
    if (key.startsWith('Wheel_') && typeof node.userData.radius === 'number') wheels.push(node);
    if (!(node instanceof Mesh)) return;

    const source = Array.isArray(node.material) ? node.material[0] : node.material;
    if (source?.name.startsWith(prefix) && isGlow(source)) {
      materials[source.name.slice(prefix.length)] = source;
    }
  });

  const beams = [lights.BeamL, lights.BeamR].filter((beam): beam is Beam => beam !== undefined);

  function headlights(on = true, candela = 22) {
    if (materials.Head) materials.Head.emissiveIntensity = on ? 6 : 0;
    for (const beam of beams) beam.intensity = on ? candela : 0;
  }

  function roll(metres: number) {
    for (const wheel of wheels) {
      const radius = wheel.userData.radius as number;
      wheel.rotation.x -= metres / radius;
    }
  }

  function scroll(seconds: number, period = 3) {
    const map = materials.Marquee?.emissiveMap;
    if (map) map.offset.x = (seconds / period) % 1;
  }

  function siren(red: number, blue: number, candela = 1.2) {
    if (!materials.Red || !materials.Blue || !lights.FlashRed || !lights.FlashBlue) return;
    materials.Red.emissiveIntensity = 7 * red;
    materials.Blue.emissiveIntensity = 7 * blue;
    lights.FlashRed.intensity = candela * red;
    lights.FlashBlue.intensity = candela * blue;
  }

  headlights();
  siren(1, 1);
  scroll(0);

  return { root, headlights, roll, scroll, siren };
}
