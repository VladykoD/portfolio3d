import { RefObject } from 'react';
import styles from './Preloader.module.scss';
import { PRELOADER_CONFIG } from './data';

export interface PreloaderProps {
  loaderRef: RefObject<HTMLDivElement>;
  textRef: RefObject<HTMLParagraphElement>;
  barRef: RefObject<HTMLDivElement>;
  label?: string;
}

export const Preloader = ({
  loaderRef,
  textRef,
  barRef,
  label = PRELOADER_CONFIG.label,
}: PreloaderProps) => (
  <div ref={loaderRef} className={styles.preloader}>
    <p ref={textRef} className={styles.preloaderText} data-text={label}>
      {label}
    </p>
    <div
      className={styles.progress}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div ref={barRef} className={styles.progressBar} />
    </div>
  </div>
);
