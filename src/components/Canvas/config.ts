export const DEFAULT_VIEWPORT_SIZES: [number, number] = [1440, 800];
export const MAX_PIXEL_RATIO = 2;

export const CAMERA_CONFIG = {
  fov: 45,
  aspect: 1,
  near: 0.05,
  far: 500,
  initialPosition: [0, 0, 80] as const,
} as const;

export const RENDERER_CONFIG = {
  toneMappingExposure: 1.2,
} as const;

export const FOG_CONFIG = {
  color: '#2B183E',
  near: 0,
  far: 31,
} as const;

export const POSTPROCESSING_CONFIG = {
  bloom: { strength: 0.3, radius: 0.2, threshold: 0.7 },
  radialRgbShift: { amount: 0.0016, innerRadius: 0.18, outerRadius: 0.72 },
  film: { noiseIntensity: 0.6, scanlinesIntensity: 0.8, scanlinesCount: 256, grayscale: false },
} as const;

export const REVEAL_CONFIG = {
  warmupFrames: 2,
  durationSec: 2.4,
  reducedMotionDurationSec: 0.6,
} as const;

export const SLIDE_DURATION_MULTIPLIER = {
  next: 1,
  prev: 0.3,
} as const;

export const CLONE_CAR_COUNT = 3;
export const CLONE_VISIBLE_FROM_SLIDE = 5;

export const HEMISPHERE_LIGHT = {
  name: 'sky fill',
  visible: true,
  skyColor: 0xd8d8d8,
  groundColor: 0x01010e,
  intensity: 4.3,
} as const;

export const AMBIENT_LIGHT = {
  name: 'ambient',
  visible: true,
  color: 0xffffff,
  intensity: 0.5,
} as const;

export const MAIN_LIGHTS = [
  {
    name: 'cool fill',
    visible: true,
    color: 0xffffff,
    intensity: 1.65,
    position: [-0.4, 6.3, 4] as const,
  },
] as const;
