import { PURPLE } from '@/assets/helpers/variables';

export const DEFAULT_VIEWPORT_SIZES: [number, number] = [1440, 800];
export const MAX_PIXEL_RATIO = 2;

export const PRELOAD_IMAGES = ['/img/stars3.svg', '/img/bg.svg'] as const;

export const CAMERA_CONFIG = {
  fov: 45,
  aspect: 1,
  near: 0.05,
  far: 150,
  initialPosition: [0, 0.5, 84] as const,
} as const;

export const MAIN_LIGHTS = [
  { name: 'main', color: 0xffffff, intensity: 8, position: [-0.4, 6.3, 4] as const },
  { name: 'main 2', color: 0xffffff, intensity: 8, position: [0.4, 1.3, 4] as const },
] as const;

export const FOG_CONFIG = {
  color: PURPLE,
  near: 12.5,
  far: 36,
} as const;

export const POSTPROCESSING_CONFIG = {
  bloom: { strength: 0.1, radius: 0.2, threshold: 0.2 },
  rgbShiftAmount: 0.00215,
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
