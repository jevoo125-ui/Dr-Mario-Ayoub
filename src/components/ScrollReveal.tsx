import React from 'react';
import { motion } from 'motion/react';
import { SCROLL_MOTION } from '../lib/motionConfig';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delay = 0,
  yOffset = SCROLL_MOTION.distance,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={SCROLL_MOTION.viewport}
      transition={{
        duration: SCROLL_MOTION.duration,
        delay,
        ease: SCROLL_MOTION.ease,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface GoldLineRevealProps {
  className?: string;
  delay?: number;
}

export const GoldLineReveal: React.FC<GoldLineRevealProps> = ({
  className = '',
  delay = 0.1,
}) => {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{
        duration: 0.7,
        delay,
        ease: SCROLL_MOTION.ease,
      }}
      className={`h-px w-full bg-gradient-to-r from-[#b89326]/70 via-[#d4af37]/35 to-transparent ltr:origin-left rtl:origin-right ${className}`}
    />
  );
};
