export interface SlideItem {
  readonly id: number;
}

export const SWIPER_CONFIG = {
  spaceBetween: 0,
  slidesPerView: 1,
  direction: 'vertical' as const,
  speed: 1000,
  mousewheel: {
    sensitivity: 1,
    releaseOnEdges: false,
  },
  pagination: {
    clickable: true,
  },
};

export const SLIDES: readonly SlideItem[] = [
  { id: 1 },
  { id: 2 },
  { id: 3 },
  { id: 4 },
  { id: 5 },
  { id: 6 },
];
