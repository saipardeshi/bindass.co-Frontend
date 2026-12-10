/* One motion language for the whole store: slow out, soft landing, no bounce. */
export const EASE = [0.22, 1, 0.36, 1] // "expo-out": quick start, long gentle settle
export const EASE_IN_OUT = [0.65, 0, 0.35, 1]

export const DURATION = {
  fast: 0.3, // buttons, small UI
  base: 0.6, // cards, text
  slow: 1.1, // section reveals
  cinematic: 1.6, // hero, large imagery
}

// critically-damped springs: follow the pointer smoothly, never overshoot
export const SPRING_SOFT = { stiffness: 80, damping: 20, mass: 0.8 }
export const SPRING_UI = { stiffness: 260, damping: 30 }

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const isFinePointer = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
