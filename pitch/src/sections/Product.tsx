import { useEffect, useRef } from 'react';
import { easeOut, onTick, range, sections } from '../lib/engine';
import { fx } from '../lib/fx';

const FACTS = ['Open-ear speaker', 'Soft silicone contact', 'One status light', 'Sanitised after every journey'];

export function Product() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const pin = el.querySelector<HTMLElement>('.pin')!;
    const intro = el.querySelector<HTMLElement>('.product-intro')!;
    const facts = el.querySelector<HTMLElement>('.product-facts')!;

    // drag to rotate
    let drag: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      drag = { x: e.clientX, y: e.clientY };
      fx.dragging = true;
      pin.classList.add('is-dragging');
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      fx.userYaw += (e.clientX - drag.x) * 0.0075;
      fx.userPitch = Math.max(-0.7, Math.min(0.7, fx.userPitch + (e.clientY - drag.y) * 0.005));
      drag = { x: e.clientX, y: e.clientY };
    };
    const up = () => {
      drag = null;
      fx.dragging = false;
      pin.classList.remove('is-dragging');
    };
    pin.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);

    const off = onTick(() => {
      const s = sections.product;
      if (!s || !s.inView) return;
      const a = easeOut(range(s.enter, 0.5, 1));
      intro.style.opacity = String(a);
      intro.style.transform = `translate3d(0, ${(1 - a) * 30}px, 0)`;
      const f = easeOut(range(s.p, 0.04, 0.3));
      facts.style.opacity = String(f);
      facts.style.transform = `translate3d(0, ${(1 - f) * 18}px, 0)`;
    });

    return () => {
      off();
      pin.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  return (
    <section className="product" data-section="product" ref={root}>
      <div className="pin">
        <div className="product-intro">
          <h2 className="display">Meet Aside.</h2>
          <p>
            An open-ear receiver for airports. It rests around your ear
            <br />
            and leaves it completely open.
          </p>
        </div>

        <ul className="product-facts">
          {FACTS.map((f) => (
            <li key={f} className="mono">
              {f}
            </li>
          ))}
        </ul>
        <div className="product-foot mono">Hardware design concept · Drag to rotate</div>
      </div>
    </section>
  );
}
