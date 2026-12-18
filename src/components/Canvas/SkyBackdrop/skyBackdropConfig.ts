import { BLACK } from '@/assets/helpers/variables';

export interface SkyBackdropTune {
  x: number;
  y: number;
  z: number;
  radius: number;
  starTile: number;
  top: string;
  bottom: string;
}

export function createDefaultSkyBackdropTune(): SkyBackdropTune {
  return {
    x: 0,
    y: 0,
    z: 0,
    radius: 220,
    starTile: 40,
    top: SKY_BACKDROP_TOP,
    bottom: SKY_BACKDROP_BOTTOM,
  };
}

export const SKY_BACKDROP_TOP = BLACK;
export const SKY_BACKDROP_BOTTOM = '#2B183E';
// Стоп из bg.svg: #391F53 начинается на 40% высоты.
export const SKY_BACKDROP_STOP = 0.4;
export const SKY_STARS_TEXTURE = '/img/stars3.svg';
