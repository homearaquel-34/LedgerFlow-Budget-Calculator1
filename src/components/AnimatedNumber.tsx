import { useEffect, useRef } from 'react';
import { useMotionValue, useReducedMotion, useSpring } from 'motion/react';

interface AnimatedNumberProps {
  value: number;
  format: (val: number) => string;
  className?: string;
}

export function AnimatedNumber({ value, format, className }: AnimatedNumberProps) {
  const prefersReducedMotion = useReducedMotion();
  const safeValue = Number.isFinite(value) ? value : 0;
  const motionVal = useMotionValue(safeValue);
  const springVal = useSpring(motionVal, {
    stiffness: 220,
    damping: 28,
    mass: 0.55,
  });
  const spanRef = useRef<HTMLSpanElement>(null);
  const formatRef = useRef(format);
  formatRef.current = format;

  useEffect(() => {
    if (prefersReducedMotion) {
      motionVal.jump(safeValue);
      if (spanRef.current) {
        spanRef.current.textContent = formatRef.current(safeValue);
      }
      return;
    }
    motionVal.set(safeValue);
  }, [safeValue, motionVal, prefersReducedMotion]);

  // Also refresh immediately if currency/format function changes while value stays same
  useEffect(() => {
    if (spanRef.current) {
      spanRef.current.textContent = format(springVal.get());
    }
  }, [format, springVal]);

  useEffect(() => {
    const unsubscribe = springVal.on('change', (latest) => {
      if (spanRef.current) {
        spanRef.current.textContent = formatRef.current(latest);
      }
    });
    return unsubscribe;
  }, [springVal]);

  return (
    <span ref={spanRef} className={className}>
      {format(safeValue)}
    </span>
  );
}
