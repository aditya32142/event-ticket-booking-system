import { useCallback, useEffect, useRef, useState } from 'react';
import type { EventCategory } from '../api/types';
import { HERO_SLIDES, type HeroSlide } from '../lib/eventMedia';

interface HeroCarouselProps {
  slides?: HeroSlide[];
  onSelectCategory?: (category: EventCategory) => void;
  compact?: boolean;
}

export function HeroCarousel({
  slides = HERO_SLIDES,
  onSelectCategory,
  compact = false,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const pointerStartX = useRef<number | null>(null);
  const total = slides.length;

  const goTo = useCallback(
    (index: number) => {
      if (total === 0) return;
      setActiveIndex(((index % total) + total) % total);
    },
    [total],
  );

  const next = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const prev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  useEffect(() => {
    if (paused || total <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((cur) => (cur + 1) % total);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, total]);

  if (total === 0) return null;

  const prevIndex = (activeIndex - 1 + total) % total;
  const nextIndex = (activeIndex + 1) % total;
  const current = slides[activeIndex]!;
  const prevSlide = slides[prevIndex]!;
  const nextSlide = slides[nextIndex]!;

  const heightClasses = compact
    ? 'h-[210px] sm:h-[260px] lg:h-[300px]'
    : 'h-[260px] sm:h-[340px] lg:h-[400px]';

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured event promotions"
      tabIndex={0}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') next();
        if (e.key === 'ArrowLeft') prev();
      }}
      onPointerDown={(e) => {
        pointerStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (pointerStartX.current === null) return;
        const delta = e.clientX - pointerStartX.current;
        pointerStartX.current = null;
        if (delta <= -40) next();
        else if (delta >= 40) prev();
      }}
      className="relative w-full select-none focus:outline-none"
    >
      {/* BookMyShow-inspired stage with partial left/right neighbor previews on md+ */}
      <div className="flex items-center justify-center gap-3 sm:gap-4 overflow-hidden">
        {/* Left partial neighbor preview */}
        <button
          type="button"
          aria-label={`Previous highlight: ${prevSlide.title}`}
          onClick={prev}
          className={`hidden md:block relative shrink-0 w-[10%] xl:w-[13%] ${heightClasses} rounded-2xl overflow-hidden opacity-60 hover:opacity-85 transition-all duration-500 scale-95 cursor-pointer bg-gradient-to-br ${prevSlide.gradient}`}
        >
          <img
            src={prevSlide.image}
            alt=""
            width={1400}
            height={600}
            decoding="async"
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-slate-950/45" />
        </button>

        {/* Active center hero slide */}
        <div
          className={`relative w-full md:w-[80%] xl:w-[74%] ${heightClasses} rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border border-violet-200/40 bg-gradient-to-br ${current.gradient} transition-all duration-500`}
        >
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              aria-hidden={idx !== activeIndex}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                idx === activeIndex ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
              }`}
            >
              <img
                src={slide.image}
                alt={slide.title}
                width={1400}
                height={600}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={idx === 0 ? 'high' : 'low'}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#120d26]/92 via-[#1e1640]/72 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-end sm:justify-center p-6 sm:p-10 lg:p-12 max-w-2xl">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-violet-500/25 border border-violet-300/35 px-3 py-1 text-xs font-semibold tracking-wide text-violet-100 backdrop-blur-xs mb-3">
                  {slide.badge}
                </span>
                <h2 className="text-xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
                  {slide.title}
                </h2>
                <p className="mt-2 sm:mt-3 text-xs sm:text-sm lg:text-base text-slate-200 line-clamp-2 sm:line-clamp-3 max-w-xl">
                  {slide.subtitle}
                </p>
                <div className="mt-4 sm:mt-6 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectCategory?.(slide.category)}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:from-violet-500 hover:to-indigo-500 transition-all duration-150 cursor-pointer"
                  >
                    {slide.ctaLabel}
                    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path
                        fillRule="evenodd"
                        d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Left / Right overlay arrows */}
          <button
            type="button"
            aria-label="Previous slide"
            onClick={prev}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/55 text-white border border-white/20 backdrop-blur-xs hover:bg-violet-700/80 transition-colors cursor-pointer"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Next slide"
            onClick={next}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/55 text-white border border-white/20 backdrop-blur-xs hover:bg-violet-700/80 transition-colors cursor-pointer"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {/* Right partial neighbor preview */}
        <button
          type="button"
          aria-label={`Next highlight: ${nextSlide.title}`}
          onClick={next}
          className={`hidden md:block relative shrink-0 w-[10%] xl:w-[13%] ${heightClasses} rounded-2xl overflow-hidden opacity-60 hover:opacity-85 transition-all duration-500 scale-95 cursor-pointer bg-gradient-to-br ${nextSlide.gradient}`}
        >
          <img
            src={nextSlide.image}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-slate-950/45" />
        </button>
      </div>

      {/* Pagination dots */}
      <div className="mt-4 flex items-center justify-center gap-2" role="tablist" aria-label="Carousel pagination">
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`Go to slide ${idx + 1}: ${slide.title}`}
              onClick={() => goTo(idx)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                isActive ? 'w-8 bg-violet-600' : 'w-2 bg-slate-300 hover:bg-violet-300'
              }`}
            />
          );
        })}
      </div>
    </section>
  );
}
