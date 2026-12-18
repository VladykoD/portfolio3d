export type CarModelKey = 'car' | 'police';

export interface CarModelTransform {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
}

// Ширина GLB 2.46. Масштаб 0.4375 = 0.35 × 1.25.
export const CAR_MODEL_SCALE = 0.55;

// Ноль GLB — земля. Старая машина имела ноль в кузове, низ был на 0.31 ниже точки анимации.
export const CAR_GROUND_OFFSET_Y = -0.31;

export const MARQUEE_PERIOD_SEC = 3.5;

export const SIREN_CONFIG = {
  periodSec: 1,
  redDelaySec: 0.5,
  blueStartPhase: 0.25,
} as const;

export const CAR_MODEL_PATHS: Record<CarModelKey, string> = {
  car: '/models/main_car.glb',
  police: '/models/police_car_recolored_v2.glb',
};

export const CAR_TEXTURE_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'alphaMap',
  'lightMap',
  'bumpMap',
  'displacementMap',
] as const;
