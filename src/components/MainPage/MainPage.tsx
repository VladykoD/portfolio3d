import clsx from 'clsx';
import styles from './styles.module.scss';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Mousewheel, Pagination } from 'swiper/modules';
import 'swiper/css';
import { useEffect, useRef, useState } from 'react';
import type { CanvasHandler } from '@/components/Canvas/CanvasHandler';

export const MainPage = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handlerRef = useRef<CanvasHandler | null>(null);
  const slideRef = useRef(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);

  slideRef.current = activeSlide;

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    let handler: CanvasHandler | null = null;
    let cancelled = false;

    import('@/components/Canvas/CanvasHandler').then(({ CanvasHandler: Handler }) => {
      if (cancelled) return;

      handler = new Handler(canvas, () => {
        if (!cancelled) setSceneReady(true);
      });
      handlerRef.current = handler;
      handler.updateSlide(slideRef.current);
    });

    return () => {
      cancelled = true;
      handler?.dispose();
      handlerRef.current = null;
      setSceneReady(false);
    };
  }, []);

  useEffect(() => {
    if (handlerRef.current) {
      handlerRef.current.updateSlide(activeSlide);
    }
  }, [activeSlide]);

  return (
    <main className={clsx(styles.hero)}>
      <canvas ref={canvasRef} className={styles.canvas} />
      {!sceneReady && <p className={styles.preloader}>Загрузка</p>}
      <Swiper
        className={styles.swiper}
        spaceBetween={0}
        slidesPerView={1}
        direction="vertical"
        speed={1000}
        mousewheel={{
          sensitivity: 1,
          releaseOnEdges: false,
        }}
        pagination={{
          clickable: true,
        }}
        modules={[Mousewheel, Pagination]}
        onSlideChange={(swiper) => setActiveSlide(swiper.realIndex)}
        //onSwiper={(swiper) => console.log(swiper)}
      >
        <SwiperSlide className={clsx(styles.slide, styles.slide__1)}>
          <div>
            {/*
            <h1>
              Дарья Владыко,
              <br /> Креативный фронтенд
            </h1>
            */}
          </div>
        </SwiperSlide>
        <SwiperSlide className={clsx(styles.slide, styles.slide__1)}>
          <div>
            {/*
            <p>
              10 лет в разработке. Мои проекты получили награды Red Dot, Awwwards, Tagline,
              Orpetron, Золотой сайт, Рейтинг рунета.
            </p>*/}
          </div>
        </SwiperSlide>
        <SwiperSlide className={clsx(styles.slide, styles.slide__1)}> </SwiperSlide>
        <SwiperSlide className={clsx(styles.slide, styles.slide__1)}> </SwiperSlide>
        <SwiperSlide className={clsx(styles.slide, styles.slide__1)}> </SwiperSlide>
        <SwiperSlide className={clsx(styles.slide, styles.slide__1)}> </SwiperSlide>
      </Swiper>
    </main>
  );
};
