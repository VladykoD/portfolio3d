import clsx from 'clsx';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Mousewheel, Pagination } from 'swiper/modules';
import 'swiper/css';
import styles from './styles.module.scss';
import { SLIDES, SWIPER_CONFIG } from './data';

export interface SlidesSwiperProps {
  onSlideChange: (slideIndex: number) => void;
}

export const SlidesSwiper = ({ onSlideChange }: SlidesSwiperProps) => (
  <Swiper
    className={styles.swiper}
    spaceBetween={SWIPER_CONFIG.spaceBetween}
    slidesPerView={SWIPER_CONFIG.slidesPerView}
    direction={SWIPER_CONFIG.direction}
    speed={SWIPER_CONFIG.speed}
    mousewheel={SWIPER_CONFIG.mousewheel}
    pagination={SWIPER_CONFIG.pagination}
    modules={[Mousewheel, Pagination]}
    onSlideChange={(swiper) => onSlideChange(swiper.realIndex)}
  >
    {SLIDES.map((slide) => (
      <SwiperSlide key={slide.id} className={clsx(styles.slide, styles.slide__1)}>
        {slide.id <= 2 ? (
          <div>
            {/*
            {slide.id === 1 && (
              <h1>
                Дарья Владыко,
                <br /> Креативный фронтенд
              </h1>
            )}
            {slide.id === 2 && (
              <p>
                10 лет в разработке. Мои проекты получили награды Red Dot, Awwwards, Tagline,
                Orpetron, Золотой сайт, Рейтинг рунета.
              </p>
            )}
            */}
          </div>
        ) : (
          ' '
        )}
      </SwiperSlide>
    ))}
  </Swiper>
);
