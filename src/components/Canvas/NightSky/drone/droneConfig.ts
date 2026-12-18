export interface DronePlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
}

// Локальные координаты внутри группы NightSky (группа двигается по moonPosition).
export const DRONE_LOCAL_Z = 113;

// Главный (ближний) дрон: справа и ниже прежнего (6, 4, 1.4), 58% прежнего размера.
export const MAIN_DRONE: DronePlacement = { x: 7.6, y: 2.5, z: DRONE_LOCAL_Z, scale: 0.81 };

export const MIRROR_DRONE: DronePlacement = { ...MAIN_DRONE, x: -MAIN_DRONE.x };

const SLIDE_COUNT = 6;

function slidesFrom(base: DronePlacement): DronePlacement[] {
  return Array.from({ length: SLIDE_COUNT }, () => ({ ...base }));
}

export const MAIN_DRONE_SLIDES = slidesFrom(MAIN_DRONE);

export const MIRROR_DRONE_SLIDES = slidesFrom(MIRROR_DRONE);

export const DRONE_BODY_TINT = 0xcec8e2;

export const DRONE_MOTION = {
  bobPx: 15,
  bobPeriod: 8,
  bobDelay: 1.35,
  lensPadPx: 2,
} as const;

export const DRONE_SPOTLIGHT = {
  color: 0x7b99ef,
  intensity: 22,
  minDistance: 25,
  distanceMargin: 1.35,
  angle: Math.PI / 9,
  penumbra: 0.7,
  decay: 2,
  // Вынос источника и начала конуса вперёд от центра дрона по оси взгляда, в радиусах дрона.
  lensOffsetFactor: 1.02,
  // Насколько выше точки привязки машины (уровень земли) целимся — центр кузова.
  targetHeightOffset: 0.35,
} as const;

export const VOLUMETRIC_CONE = {
  radialSegments: 32,
  // Радиус у линзы в долях радиуса дрона.
  topRadiusFactor: 0.2,
  // Угол раскрытия визуального конуса совпадает с углом SpotLight.
  spreadAngle: Math.PI / 9,
  colorLens: 0xedf2ff,
  colorBeam: 0x7b99ef,
  opacity: 0.18,
  renderOrder: 2,
} as const;
