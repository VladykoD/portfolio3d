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
  scale: number;
}

export function createDefaultSmokeTune(): SmokeTune {
  return {
    x: 0,
    y: -0.4,
    z: -23.6,
    width: 120,
    height: 3.2,
    deep: '#2B183E',
    sky: '#2B183E',
    density: 1,
    wisp: 0.45,
    fade: 0.72,
    scale: 3.2,
  };
}
