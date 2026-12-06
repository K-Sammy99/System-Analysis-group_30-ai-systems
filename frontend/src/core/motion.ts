import { useEffect, useRef, useState } from 'react';

// Motion utilities built on IntersectionObserver + CSS classes + requestAnimationFrame.
// Every effect checks the reduced-motion flag on <html data-motion>.

export const motionReduced = () => document.documentElement.dataset.motion === 'reduced';

/** Adds `is-visible` to elements with [data-reveal] inside the returned ref when they scroll into view. */
export const useReveal = <T extends HTMLElement>(deps: unknown[] = []) => {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (motionReduced() || typeof IntersectionObserver === 'undefined') {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    items.forEach((el, i) => {
      if (!el.style.getPropertyValue('--stagger')) el.style.setProperty('--stagger', `${(i % 6) * 70}ms`);
      io.observe(el);
    });
    // Fallback for fast scrolls and anchor jumps that skip past an element without it ever intersecting.
    let raf = 0;
    const sweep = () => {
      raf = 0;
      const limit = window.innerHeight;
      items.forEach((el) => {
        if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top < limit) {
          el.classList.add('is-visible');
          io.unobserve(el);
        }
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(sweep); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { io.disconnect(); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
};

/** Counts from 0 to `target` once the element is visible. */
export const useCountUp = (target: number, duration = 1400) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (motionReduced() || typeof IntersectionObserver === 'undefined') {
      setValue(target);
      return;
    }
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setValue(Math.round(target * eased));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, duration]);
  return { ref, value };
};
