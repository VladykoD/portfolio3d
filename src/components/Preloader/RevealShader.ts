/**
 * Переход-раскрытие: полоса загрузки по центру (y = 0.5) «коротит» и взрывается
 * в рой рваных глич-полос. Полосы разлетаются вверх и вниз, а за ними из центра
 * открывается окно со сценой — рой полос служит его верхней и нижней границей.
 * У границ окна и в зоне полос строки сцены рвутся по горизонтали и расслаиваются по RGB.
 * uProgress 0 — фон загрузки с центральной линией, 1 — сцена как есть.
 * Цвета — палитра сайта: фон #01010E, ядро #EAFCFF, тёплый неон #E59036,
 * акценты #DE527F, #566DCA / #7B99EF и мягкая подложка #471F53.
 */
import { Color, Vector2 } from 'three';
import {
  REVEAL_DEFAULTS,
  REVEAL_FRAGMENT_SHADER,
  REVEAL_PALETTE,
  REVEAL_VERTEX_SHADER,
} from './revealShaderSource';

// Палитра задана числами sRGB: после GammaCorrectionShader кадр уже в sRGB,
// а THREE.Color перевёл бы hex в линейное пространство.
const srgb = (hex: number) =>
  new Color().setRGB(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

export const RevealShader = {
  name: 'RevealShader',

  uniforms: {
    tDiffuse: { value: null },
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uResolution: { value: new Vector2(1, 1) },
    uStripeCount: { value: REVEAL_DEFAULTS.stripeCount },
    uSmear: { value: REVEAL_DEFAULTS.smear },
    uGlow: { value: REVEAL_DEFAULTS.glow },
    uGlitch: { value: REVEAL_DEFAULTS.glitch },
    uBg: { value: srgb(REVEAL_PALETTE.bg) },
    uCore: { value: srgb(REVEAL_PALETTE.core) },
    uYellow: { value: srgb(REVEAL_PALETTE.yellow) },
    uPink: { value: srgb(REVEAL_PALETTE.pink) },
    uBlue: { value: srgb(REVEAL_PALETTE.blue) },
    uBlueLight: { value: srgb(REVEAL_PALETTE.blueLight) },
    uPurple: { value: srgb(REVEAL_PALETTE.purple) },
  },

  vertexShader: REVEAL_VERTEX_SHADER,
  fragmentShader: REVEAL_FRAGMENT_SHADER,
};
