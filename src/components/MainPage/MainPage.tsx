import clsx from 'clsx';
import styles from './styles.module.scss';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Mousewheel, Pagination } from 'swiper/modules';
import 'swiper/css';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { CanvasHandler } from '@/components/Canvas/CanvasHandler';

type LoaderPhase = 'loading' | 'starting' | 'playing' | 'done';

export const MainPage = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  const handlerRef = useRef<CanvasHandler | null>(null);
  const slideRef = useRef(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const [phase, setPhase] = useState<LoaderPhase>('loading');

  slideRef.current = activeSlide;

  useEffect(() => {
    const canvas = canvasRef.current;
    const bar = barRef.current;
    if (!canvas) return;

    let handler: CanvasHandler | null = null;
    let cancelled = false;
    let target = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    import('@/components/Canvas/CanvasHandler').then(({ CanvasHandler: Handler }) => {
      if (cancelled) return;

      handler = new Handler(
        canvas,
        () => {
          if (!bar) return;
          gsap.to(bar, {
            scaleX: 1,
            duration: reducedMotion.matches ? 0 : 0.25 / 1.3,
            overwrite: true,
            onComplete: () => setPhase(reducedMotion.matches ? 'done' : 'starting'),
          });
        },
        (progress) => {
          if (!bar) return;
          target = Math.max(target, Math.min(progress, 0.99));
          gsap.to(bar, { scaleX: target, duration: reducedMotion.matches ? 0 : 0.3 / 1.3, overwrite: true });
        },
      );
      handlerRef.current = handler;
      handler.updateSlide(slideRef.current);
    });

    return () => {
      cancelled = true;
      if (bar) gsap.killTweensOf(bar);
      handler?.dispose();
      handlerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase !== 'starting' && phase !== 'playing') return;

    // Не держим сцену закрытой при зависшей загрузке. Последний кадр WebP прозрачный.
    const timer = window.setTimeout(() => setPhase('done'), phase === 'starting' ? 5000 : 3600);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (handlerRef.current) {
      handlerRef.current.updateSlide(activeSlide);
    }
  }, [activeSlide]);

  return (
    <main className={clsx(styles.hero)}>
      <canvas ref={canvasRef} className={styles.canvas} />
      {(phase === 'starting' || phase === 'playing') && (
        <img
          className={styles.reveal}
          src="/img/reveal.webp"
          alt=""
          width={592}
          height={772}
          onLoad={() => setPhase('playing')}
          onError={() => setPhase('done')}
        />
      )}
      {(phase === 'loading' || phase === 'starting') && (
        <div className={styles.preloader}>
          <p className={styles.preloaderText}>Загрузка</p>
          <div
            className={styles.progress}
            role="progressbar"
            aria-label="Загрузка"
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div ref={barRef} className={styles.progressBar} />
          </div>
        </div>
      )}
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
