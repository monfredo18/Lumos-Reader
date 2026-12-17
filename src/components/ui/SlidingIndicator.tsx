import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

interface Box { x: number; y: number; w: number; h: number }

/**
 * Mede o item ativo (aria-current="page" ou aria-checked="true") dentro do contêiner,
 * para que um indicador deslize até ele. O contêiner precisa ser `position: relative`.
 */
export function useSlidingIndicator<T extends HTMLElement>(deps: unknown[]): { ref: RefObject<T>; box: Box | null; animate: boolean } {
  const ref = useRef<T>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [animate, setAnimate] = useState(false);

  const measure = useCallback(() => {
    const c = ref.current;
    const a = c?.querySelector<HTMLElement>('[aria-current="page"],[aria-checked="true"]');
    setBox(c && a ? { x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight } : null);
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(measure, deps);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ro = new ResizeObserver(measure);
    ro.observe(c);
    c.querySelectorAll('a,button').forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [measure, deps.length]);

  // Só anima depois da primeira posição, para o indicador não "voar" desde o canto ao carregar.
  useEffect(() => {
    if (box && !animate) { const id = requestAnimationFrame(() => setAnimate(true)); return () => cancelAnimationFrame(id); }
  }, [box, animate]);

  return { ref, box, animate };
}

interface IndicatorProps { box: Box | null; animate: boolean; className?: string; style?: React.CSSProperties }

export function Indicator({ box, animate, className = '', style }: IndicatorProps) {
  return (
    <span aria-hidden="true"
      className={`pointer-events-none absolute left-0 top-0 ${animate ? 'transition-[transform,width,height,opacity] duration-300 ease-out motion-reduce:transition-none' : ''} ${className}`}
      style={{ transform: `translate(${box?.x ?? 0}px, ${box?.y ?? 0}px)`, width: box?.w ?? 0, height: box?.h ?? 0, opacity: box ? 1 : 0, ...style }} />
  );
}
