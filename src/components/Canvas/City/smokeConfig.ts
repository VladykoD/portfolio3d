import { PURPLE } from '@/assets/helpers/variables';

export interface SmokeTune {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  deep: string;
  sky: string;
  density: number;
  wisp: number;
  fade: number;
  speed: number;
  scale: number;
}

export function createDefaultSmokeTune(): SmokeTune {
  return {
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
}

export const SMOKE_SLIDE_THRESHOLD = 5;
export const SMOKE_PREVIEW_DURATION = 0.4;
export const SMOKE_SLIDE_DURATION = 0.8;
