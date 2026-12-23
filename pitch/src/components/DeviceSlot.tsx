import { useEffect, useRef } from 'react';
import { slots, type Slot } from '../lib/fx';

type Props = {
  className?: string;
  fit?: number;
  rot?: [number, number, number];
  /** 0 … 1, read every frame (pass a ref-backed getter for smooth changes) */
  led: () => number;
  active?: () => number;
};

/** A DOM rectangle the WebGL stage renders a live device into. */
export function DeviceSlot({ className, fit = 0.82, rot = [0.1, -0.45, 0.02], led, active }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const getters = useRef({ led, active });
  getters.current = { led, active };

  useEffect(() => {
    const slot: Slot = {
      el: ref.current!,
      fit,
      rot,
      led: () => getters.current.led(),
      active: () => (getters.current.active ? getters.current.active() : 0),
      phase: Math.random() * 6,
    };
    slots.add(slot);
    return () => {
      slots.delete(slot);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit, rot[0], rot[1], rot[2]]);

  return <div ref={ref} className={`device-slot ${className ?? ''}`} aria-hidden />;
}
