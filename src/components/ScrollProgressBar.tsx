import React from 'react';
import { motion, useScroll, useSpring } from 'motion/react';

export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 inset-x-0 z-50 h-[2.5px] bg-gradient-to-r from-[#b89326] via-[#fae8b4] to-[#d4af37] ltr:origin-left rtl:origin-right pointer-events-none shadow-[0_0_10px_rgba(212,175,55,0.55)]"
    />
  );
};
