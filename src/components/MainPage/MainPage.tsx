import clsx from 'clsx';
import styles from './styles.module.scss';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Mousewheel, Pagination } from 'swiper/modules';
import 'swiper/css';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { CanvasHandler } from '@/components/Canvas/CanvasHandler';

type LoaderPhase = 'loading' | 'revealing' | 'done';

// Пауза на заполненном прогресс-баре перед раскрытием.
// Короткая пауза на заполненной полосе перед раскрытием.
const LOADED_BEAT = 180;

export const MainPage = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loaderRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLParagraphElement | null>(null);

  const handlerRef = useRef<CanvasHandler | null>(null);
  const slideRef = useRef(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const [phase, setPhase] = useState<LoaderPhase>('loading');

  slideRef.current = activeSlide;

  useEffect(() => {
    const canvas = canvasRef.current;
    const bar = barRef.current;
    const loader = loaderRef.current;
    const text = textRef.current;
    if (!canvas) return;

    let handler: CanvasHandler | null = null;
    let cancelled = false;
    let raf = 0;
    let beatTimer = 0;
    let target = 0;
    let shown = 0;
    let ready = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Полоса плавно догоняет реальный прогресс, без рывков между файлами.
    const tick = () => {
      if (cancelled) return;
      shown += (target - shown) * 0.12;
      if (target - shown < 0.002) shown = target;
      if (bar) bar.style.transform = `scaleX(${shown})`;

      if (ready && shown >= 1) {
        beatTimer = window.setTimeout(() => {
          if (cancelled) return;
          if (!handler) {
            setPhase('done');
            return;
          }
          // Шейдер рисует первый кадр (фон #01010E + центральная линия), и только потом
          // фон оверлея и DOM-полоса мгновенно убираются — линия подменяется без мигания.
          handler.reveal(
            () => setPhase('done'),
            () => {
              if (cancelled) return;
              setPhase('revealing');
              if (loader) loader.style.background = 'transparent';
              if (bar) bar.style.visibility = 'hidden';
              if (text) {
                // CSS-анимация мерцания держит opacity, поэтому на время ухода её выключаем.
                text.style.animation = 'none';
                text.style.setProperty('--glitch-copies', 'hidden');
                gsap.to(text, {
                  opacity: 0,
                  duration: reducedMotion.matches ? 0 : 0.25,
                  ease: 'none',
                });
              }
            },
          );
        }, LOADED_BEAT);
        return;
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    import('@/components/Canvas/CanvasHandler').then(({ CanvasHandler: Handler }) => {
      if (cancelled) return;

      handler = new Handler(
        canvas,
        () => {
          ready = true;
          target = 1;
        },
        (progress) => {
          target = Math.max(target, Math.min(progress, ready ? 1 : 0.99));
        },
      );
      handlerRef.current = handler;
      handler.updateSlide(slideRef.current);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(beatTimer);
      if (text) gsap.killTweensOf(text);
      handler?.dispose();
      handlerRef.current = null;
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
      {(phase === 'loading' || phase === 'revealing') && (
        <div ref={loaderRef} className={styles.preloader}>
          <p ref={textRef} className={styles.preloaderText} data-text="Загрузка">
            Загрузка
          </p>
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
