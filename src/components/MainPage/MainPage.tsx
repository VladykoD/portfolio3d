import { useState } from 'react';
import clsx from 'clsx';
import styles from './styles.module.scss';
import { Preloader, usePreloader } from '@/components/Preloader';
import { SlidesSwiper } from './SlidesSwiper';

export const MainPage = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const { canvasRef, loaderRef, barRef, textRef, phase } = usePreloader(activeSlide);
  const isPreloaderVisible = phase === 'loading' || phase === 'revealing';

  return (
    <main className={clsx(styles.hero)}>
      <canvas ref={canvasRef} className={styles.canvas} />
      {isPreloaderVisible && (
        <Preloader loaderRef={loaderRef} textRef={textRef} barRef={barRef} />
      )}
      <SlidesSwiper onSlideChange={setActiveSlide} />
    </main>
  );
};
