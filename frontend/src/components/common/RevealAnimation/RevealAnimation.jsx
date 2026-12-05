import React from 'react';
import { motion } from 'framer-motion';
import './RevealAnimation.css';

export default function RevealAnimation({
  children,
  delay = 0,
  duration = 0.65,
  yOffset = 24,
  direction = 'up', // 'up' | 'down' | 'left' | 'right' | 'none'
  className = '',
  threshold = 0.15,
}) {
  const getInitialPosition = () => {
    switch (direction) {
      case 'up':
        return { opacity: 0, y: yOffset };
      case 'down':
        return { opacity: 0, y: -yOffset };
      case 'left':
        return { opacity: 0, x: yOffset };
      case 'right':
        return { opacity: 0, x: -yOffset };
      case 'none':
      default:
        return { opacity: 0 };
    }
  };

  const getTargetPosition = () => {
    switch (direction) {
      case 'up':
      case 'down':
        return { opacity: 1, y: 0 };
      case 'left':
      case 'right':
        return { opacity: 1, x: 0 };
      case 'none':
      default:
        return { opacity: 1 };
    }
  };

  return (
    <motion.div
      initial={getInitialPosition()}
      whileInView={getTargetPosition()}
      viewport={{ once: true, amount: threshold }}
      transition={{
        duration,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`reveal-anim-wrapper ${className}`}
    >
      {children}
    </motion.div>
  );
}
