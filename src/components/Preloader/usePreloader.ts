import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { CanvasHandler } from '@/components/Canvas/CanvasHandler';
import { isPreloaderDisabled, LoaderPhase, PRELOADER_CONFIG } from './data';

export function usePreloader(activeSlide: number) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loaderRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLParagraphElement | null>(null);

  const handlerRef = useRef<CanvasHandler | null>(null);
  const slideRef = useRef(activeSlide);
  const [phase, setPhase] = useState<LoaderPhase>(isPreloaderDisabled ? 'done' : 'loading');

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

    const handleRevealStart = () => {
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
          duration: reducedMotion.matches ? 0 : PRELOADER_CONFIG.textFadeDurationSec,
          ease: 'none',
        });
      }
    };

    const startReveal = () => {
      if (cancelled) return;
      if (!handler) {
        setPhase('done');
        return;
      }
      // Шейдер рисует первый кадр (фон #01010E + центральная линия), и только потом
      // фон оверлея и DOM-полоса мгновенно убираются — линия подменяется без мигания.
      handler.reveal(() => setPhase('done'), handleRevealStart);
    };

    // Полоса плавно догоняет реальный прогресс, без рывков между файлами.
    const tick = () => {
      if (cancelled) return;
      shown += (target - shown) * PRELOADER_CONFIG.progressLerp;
      if (target - shown < PRELOADER_CONFIG.progressSnapEpsilon) shown = target;
      if (bar) bar.style.transform = `scaleX(${shown})`;

      if (ready && shown >= 1) {
        beatTimer = window.setTimeout(startReveal, PRELOADER_CONFIG.loadedBeatMs);
        return;
      }

      raf = requestAnimationFrame(tick);
    };
    if (!isPreloaderDisabled) raf = requestAnimationFrame(tick);

    void import('@/components/Canvas/CanvasHandler').then(({ CanvasHandler: Handler }) => {
      if (cancelled) return;

      handler = new Handler(
        canvas,
        () => {
          ready = true;
          target = 1;
          if (isPreloaderDisabled) setPhase('done');
        },
        (progress) => {
          const cap = ready ? 1 : PRELOADER_CONFIG.preReadyMaxProgress;
          target = Math.max(target, Math.min(progress, cap));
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
    handlerRef.current?.updateSlide(activeSlide);
  }, [activeSlide]);

  return {
    canvasRef,
    loaderRef,
    barRef,
    textRef,
    phase,
  };
}
