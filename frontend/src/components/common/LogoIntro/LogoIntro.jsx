import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './LogoIntro.css';

export default function LogoIntro({ onComplete }) {
  const [phase, setPhase] = useState('playing'); // 'playing' | 'docking' | 'finished'
  const [targetRect, setTargetRect] = useState(null);
  const videoRef = useRef(null);

  // Measure navbar logo position to dock seamlessly
  const measureNavbarLogo = () => {
    const navbarLogo = document.querySelector('.navbar-brand') || document.querySelector('.navbar-logo-image');
    if (navbarLogo) {
      const rect = navbarLogo.getBoundingClientRect();
      setTargetRect({
        top: rect.top,
        left: rect.left,
        width: rect.width || 160,
        height: rect.height || 42,
      });
    } else {
      // Fallback sensible coordinates for navbar logo
      setTargetRect({
        top: 20,
        left: 24,
        width: 160,
        height: 42,
      });
    }
  };

  useEffect(() => {
    measureNavbarLogo();
    window.addEventListener('resize', measureNavbarLogo);
    return () => window.removeEventListener('resize', measureNavbarLogo);
  }, []);

  const triggerDocking = () => {
    if (phase !== 'playing') return;
    measureNavbarLogo();
    setPhase('docking');
    
    // Allow docking animation to glide into position before removing overlay
    setTimeout(() => {
      setPhase('finished');
      if (onComplete) onComplete();
    }, 700);
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && phase === 'playing') {
      // The logo drawing settles around 2.4s of the 3.0s video
      if (videoRef.current.currentTime >= 2.35) {
        triggerDocking();
      }
    }
  };

  // Fallback safety timer if video fails to autoplay
  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      if (phase === 'playing') {
        triggerDocking();
      }
    }, 2800);

    return () => clearTimeout(fallbackTimer);
  }, [phase]);

  if (phase === 'finished') {
    return null;
  }

  // Calculate dynamic transform to navbar position during docking
  const getLogoStyle = () => {
    if (phase === 'docking' && targetRect) {
      const windowWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
      const windowHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
      
      const centerX = windowWidth / 2;
      const centerY = windowHeight / 2;
      
      const targetCenterX = targetRect.left + targetRect.width / 2;
      const targetCenterY = targetRect.top + targetRect.height / 2;
      
      const deltaX = targetCenterX - centerX;
      const deltaY = targetCenterY - centerY;
      
      // Initial centered logo box is roughly 420px wide
      const initialWidth = Math.min(windowWidth * 0.72, 480);
      const targetScale = targetRect.width / initialWidth;

      return {
        transform: `translate(${deltaX}px, ${deltaY}px) scale(${targetScale})`,
        opacity: 0.95,
        transition: 'transform 0.68s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.5s ease-out',
      };
    }
    return {
      transform: 'translate(0px, 0px) scale(1)',
      opacity: 1,
      transition: 'transform 0.4s ease-out',
    };
  };

  return (
    <div
      className={`logo-intro-curtain ${phase === 'docking' ? 'curtain-fade-out' : ''}`}
      aria-label="AURVEE Group Intro Animation"
      role="dialog"
      aria-modal="true"
    >
      {/* Background grain texture for luxury analog editorial feel */}
      <div className="logo-intro-grain" aria-hidden="true" />

      {/* Center Animated Logo / Video Stage */}
      <div className="logo-intro-stage" style={getLogoStyle()}>
        <video
          ref={videoRef}
          className="logo-intro-video-player"
          src="/assets/icons/animation/logo-intro.mp4"
          autoPlay
          muted
          playsInline
          preload="auto"
          onTimeUpdate={handleTimeUpdate}
          onEnded={triggerDocking}
        />
        {/* Transparent logo crisp fallback in case video is loading */}
        <img
          src="/assets/icons/logo-transparent.png"
          alt="AURVEE Group"
          className="logo-intro-static-fallback"
        />
      </div>

      {/* Minimal luxury skip control */}
      <button
        type="button"
        className="logo-intro-skip-button"
        onClick={triggerDocking}
        aria-label="Skip intro animation"
      >
        <span>ENTER SITE</span>
        <span className="skip-arrow">→</span>
      </button>
    </div>
  );
}
