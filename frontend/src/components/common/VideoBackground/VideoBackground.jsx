import React, { useRef, useState, useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import './VideoBackground.css';

export default function VideoBackground({
  videoSrc = '/assets/videos/hero-cinematic.mp4',
  posterSrc = '/assets/images/general/hero-poster.jpg',
  overlayOpacity = 0.65,
  showSoundToggle = true,
  className = '',
  children,
}) {
  const videoRef = useRef(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [hasVideoError, setHasVideoError] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Ensure playsInline and autoplay work across all browsers
    video.muted = true;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Autoplay may be restricted or waiting for interaction
      });
    }
  }, [videoSrc]);

  const toggleSound = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  return (
    <div className={`video-bg-container ${className}`}>
      {/* Poster Image fallback */}
      <img
        src={posterSrc}
        alt="Visual Background"
        className={`video-bg-poster ${isVideoLoaded && !hasVideoError ? 'video-bg-poster-fade' : ''}`}
      />

      {/* Video Element */}
      {!hasVideoError && (
        <video
          ref={videoRef}
          className="video-bg-element"
          autoPlay
          muted
          loop
          playsInline
          onCanPlay={() => setIsVideoLoaded(true)}
          onError={() => setHasVideoError(true)}
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      )}

      {/* Dark Overlay for readability */}
      <div
        className="video-bg-overlay"
        style={{ backgroundColor: `rgba(11, 11, 11, ${overlayOpacity})` }}
      />

      {/* Sound Toggle (if audio track present and enabled) */}
      {showSoundToggle && isVideoLoaded && !hasVideoError && (
        <button
          type="button"
          onClick={toggleSound}
          className="video-sound-toggle"
          aria-label={isMuted ? 'Unmute video audio' : 'Mute video audio'}
          title={isMuted ? 'Unmute audio' : 'Mute audio'}
        >
          {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          <span className="sound-label">{isMuted ? 'Muted' : 'Sound On'}</span>
        </button>
      )}

      {/* Embedded Content if any */}
      {children && <div className="video-bg-content">{children}</div>}
    </div>
  );
}
