import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  blur?: boolean;
  durationMs?: number;
  delayMs?: number;
  threshold?: number;
};

/** Lightweight FadeContent (React Bits–style scroll reveal, no GSAP). */
export function FadeContent({
  children,
  className = '',
  style,
  blur = true,
  durationMs = 700,
  delayMs = 0,
  threshold = 0.14,
}: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const motionQuery =
      typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (motionQuery?.matches) {
      setVisible(true);
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return (
    <div
      ref={ref}
      className={`lp-fade-content${visible ? ' lp-fade-content-live' : ''}${className ? ` ${className}` : ''}`}
      style={
        {
          ...style,
          '--lp-fade-duration': `${durationMs}ms`,
          '--lp-fade-delay': `${delayMs}ms`,
          '--lp-fade-blur': blur ? '10px' : '0px',
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}

export default FadeContent;
