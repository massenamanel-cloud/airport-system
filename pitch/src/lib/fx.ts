/** Mutable, per-frame state shared between DOM sections and the WebGL scene. */

export type LedMode = 'pose' | 'off' | 'pulse' | 'on';

export const fx = {
  /** how the status LED of the hero device behaves right now */
  ledMode: 'pose' as LedMode,
  /** extra rotation from dragging the product */
  userYaw: 0,
  userPitch: 0,
  dragging: false,
  /** screen-space positions (px) of the named parts of the main device */
  anchors: {
    speaker: { x: 0, y: 0 },
    led: { x: 0, y: 0 },
    band: { x: 0, y: 0 },
    cushion: { x: 0, y: 0 },
    logo: { x: 0, y: 0 },
  },
  mainVisible: false,
};

/** Small devices rendered into DOM-tracked rectangles (demo cards, family panel …) */
export type Slot = {
  el: HTMLElement;
  /** fraction of the slot's smaller side the device should fill */
  fit: number;
  rot: [number, number, number];
  /** 0 … 1 LED brightness, read every frame */
  led: () => number;
  /** 0 … 1 "is active" → a little extra life in the motion */
  active?: () => number;
  phase: number;
};

export const slots = new Set<Slot>();

/** the opening scene: 0 = airport from above, 1 = close on the one person in red */
export const intro = { zoom: 0, dark: false };
