export const SCROLL_MOTION = {
  duration: 0.55,
  fastDuration: 0.4,
  stagger: 0.07,
  distance: 22,
  ease: [0.16, 1, 0.3, 1] as const,
  viewport: {
    once: true,
    amount: 0.14,
  },
} as const;
