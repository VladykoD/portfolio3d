export type LoaderPhase = 'loading' | 'revealing' | 'done';

/** true только при NEXT_PUBLIC_DISABLE_PRELOADER=true; иначе прелоадер как обычно. */
export const isPreloaderDisabled = process.env.NEXT_PUBLIC_DISABLE_PRELOADER === 'true';

export const PRELOADER_CONFIG = {
  /** Короткая пауза на заполненной полосе перед раскрытием (мс). */
  loadedBeatMs: 180,
  progressLerp: 0.12,
  progressSnapEpsilon: 0.002,
  preReadyMaxProgress: 0.99,
  textFadeDurationSec: 0.25,
  label: 'Загрузка',
} as const;
