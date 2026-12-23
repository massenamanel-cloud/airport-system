/** A 3D scene tells its card which moment of its little story is on (`data-step`). */
export const stepEls: Record<string, HTMLElement | null> = {};
export function setStep(key: string, n: number) {
  const el = stepEls[key];
  if (el && el.dataset.step !== String(n)) el.dataset.step = String(n);
}
