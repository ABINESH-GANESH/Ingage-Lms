import React, { useEffect, useRef, useState } from 'react';

export type RevealVariant =
  | 'fade-up'
  | 'fade-left'
  | 'fade-right'
  | 'scale-up'
  | 'blur-clear';

export interface UseScrollRevealOptions {
  /** Fraction of element visibility required to trigger (default: 0.15) */
  threshold?: number;
  /** IntersectionObserver rootMargin (default: '0px 0px -6% 0px') */
  rootMargin?: string;
  /** Keep visible once revealed to prevent distracting flicker on scroll (default: true) */
  once?: boolean;
}

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Reusable IntersectionObserver hook for smooth scroll-triggered reveals.
 * Handles upward & downward scroll, tall sections on small viewports,
 * and React route transitions cleanly.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
  options: UseScrollRevealOptions = {}
) {
  const {
    threshold = 0.15,
    rootMargin = '0px 0px -5% 0px',
    once = true,
  } = options;

  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    if (prefersReducedMotion()) {
      setIsVisible(true);
      return;
    }

    const element = ref.current;
    if (!element) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    // Clamp threshold for tall sections (e.g., mobile screens) so they never stay hidden
    const rect = element.getBoundingClientRect();
    const viewportHeight = window.innerHeight || 800;
    const effectiveThreshold =
      rect.height > viewportHeight * 0.75
        ? Math.min(threshold, 0.05)
        : Math.min(Math.max(threshold, 0.05), 0.25);

    // Reveal immediately if already within the active viewport on mount / route change
    const initialInView =
      rect.top < viewportHeight * 0.96 && rect.bottom > viewportHeight * 0.04;
    if (initialInView) {
      const rafId = requestAnimationFrame(() => setIsVisible(true));
      if (once) {
        return () => cancelAnimationFrame(rafId);
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            if (once) {
              observer.unobserve(entry.target);
            }
          } else if (!once) {
            setIsVisible(false);
          }
        }
      },
      {
        threshold: effectiveThreshold,
        rootMargin,
      }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [threshold, rootMargin, once]);

  return { ref, isVisible };
}

export interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  /** Additional delay in ms before starting transition */
  delay?: number;
  /** Stagger index; adds staggerIndex * staggerStep ms to delay (capped at 6 steps) */
  staggerIndex?: number;
  /** Milliseconds per stagger step (default: 90ms) */
  staggerStep?: number;
  /** Transition duration in ms (recommended: 600-900ms, default: 700ms) */
  duration?: number;
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
  className?: string;
  style?: React.CSSProperties;
  as?: 'div' | 'section' | 'article' | 'header' | 'footer' | 'span';
}

/**
 * Reusable scroll-reveal wrapper powered by IntersectionObserver and GPU transforms.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'fade-up',
  delay = 0,
  staggerIndex,
  staggerStep = 90,
  duration = 700,
  threshold = 0.15,
  rootMargin = '0px 0px -5% 0px',
  once = true,
  className = '',
  style,
  as: Component = 'div',
}) => {
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>({
    threshold,
    rootMargin,
    once,
  });

  const computedDelay =
    delay + (staggerIndex !== undefined ? Math.min(Math.max(staggerIndex, 0), 6) * staggerStep : 0);

  const variantClass = `sr-${variant}`;
  const cssVars = {
    '--sr-duration': `${duration}ms`,
    '--sr-delay': `${computedDelay}ms`,
    ...style,
  } as React.CSSProperties;

  return (
    <Component
      ref={ref as any}
      style={cssVars}
      className={`sr-item ${variantClass} ${isVisible ? 'sr-visible' : ''} ${className}`.trim()}
    >
      {children}
    </Component>
  );
};

export interface ParallaxLayerProps {
  children?: React.ReactNode;
  /** Relative vertical offset factor (e.g. -0.12 to 0.15). Disabled on mobile & reduced-motion. */
  speed?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Lightweight passive-scroll + requestAnimationFrame parallax wrapper for subtle background depth.
 */
export const ParallaxLayer: React.FC<ParallaxLayerProps> = ({
  children,
  speed = -0.1,
  className = '',
  style,
}) => {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (typeof window === 'undefined' || window.innerWidth < 1024) return;

    let rafId: number | null = null;

    const updatePosition = () => {
      rafId = null;
      const el = layerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportCenter = (window.innerHeight || 800) / 2;
      const elementCenter = rect.top + rect.height / 2;
      const delta = (elementCenter - viewportCenter) * speed;
      const clamped = Math.max(-42, Math.min(42, delta));
      el.style.transform = `translate3d(0, ${clamped.toFixed(2)}px, 0)`;
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(updatePosition);
    };

    updatePosition();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [speed]);

  return (
    <div
      ref={layerRef}
      style={{ willChange: 'transform', ...style }}
      className={className}
    >
      {children}
    </div>
  );
};
