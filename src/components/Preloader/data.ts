export type LoaderPhase = 'loading' | 'revealing' | 'done';

export const PRELOADER_CONFIG = {
  /** Короткая пауза на заполненной полосе перед раскрытием (мс). */
  loadedBeatMs: 180,
  progressLerp: 0.12,
  progressSnapEpsilon: 0.002,
  preReadyMaxProgress: 0.99,
  textFadeDurationSec: 0.25,
  label: 'Загрузка',
} as const;
