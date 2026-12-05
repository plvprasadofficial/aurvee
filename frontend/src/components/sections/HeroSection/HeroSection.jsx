import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import VideoBackground from '../../common/VideoBackground/VideoBackground';
import RevealAnimation from '../../common/RevealAnimation/RevealAnimation';
import { navigationLinks } from '../../../data/navigation';
import { companyDetails, whatsappUrl } from '../../../config/company';
import { useAuth } from '../../../auth/AuthContext';
import { divisionPath } from '../../../utils/divisionPaths';
import './HeroSection.css';

export default function HeroSection() {
  const { siteContent, divisions } = useAuth();
  const bookTalentLink = siteContent.bookTalentLink || '/talent';
  const reachOutLink = siteContent.reachOutLink || '/contact';
  const isExternal = (url) => /^(https?:|mailto:|tel:)/i.test(url);
  const divisionLinks = divisions.map((division) => ({ label: division.name, path: divisionPath(division), external: Boolean(division.external) }));
  const [showMoreSocials, setShowMoreSocials] = useState(false);
  const landingLinks = [
    ...navigationLinks.filter((item) => item.path !== '/contact'),
    { label: 'CONTACT', path: '/contact' },
    ...divisionLinks.filter((item) => item.external),
  ];

  return (
    <section className="hero-section" aria-label="Hero Introduction">
      {/* Cinematic Video Background with Sound Toggle and Poster fallback */}
      <VideoBackground
        videoSrc="/assets/videos/hero-cinematic.mp4"
        posterSrc="/assets/images/general/hero-poster.jpg"
        overlayOpacity={0.62}
        showSoundToggle={false}
      />

      <div className="hero-container">
        <div className="hero-content">
          <RevealAnimation delay={0.25} yOffset={28} className="hero-logo-reveal">
            <h1 className="hero-headline">
              <svg className="hero-logo" viewBox="0 380 1080 360" role="img" aria-labelledby="hero-logo-title">
                <title id="hero-logo-title">AURVEE GROUP, ESTD 2024</title>
                <defs>
                  <mask id="hero-logo-year-mask" maskUnits="userSpaceOnUse" x="0" y="380" width="1080" height="360">
                    <rect x="0" y="380" width="1080" height="360" fill="white" />
                    <rect x="45" y="443" width="148" height="53" fill="black" />
                  </mask>
                </defs>
                <image
                  href="/assets/icons/logo-transparent.png"
                  x="0"
                  y="0"
                  width="1080"
                  height="1080"
                  mask="url(#hero-logo-year-mask)"
                  style={{ filter: 'invert(1)' }}
                />
                <text x="54" y="480" fill="white" fontFamily="Arial, sans-serif" fontSize="25" fontWeight="400">
                  ESTD 2024
                </text>
              </svg>
            </h1>
          </RevealAnimation>

          <RevealAnimation delay={0.4} yOffset={20}>
          {siteContent.headline && <p className="hero-supporting-text">{siteContent.headline}</p>}

          </RevealAnimation>

          <RevealAnimation delay={0.55} yOffset={16} className="hero-tabs-reveal">
            <nav className="hero-tab-switcher" aria-label="MAIN NAVIGATION">
              {landingLinks.map((item) => item.external ? (
                <a key={item.label} className="hero-tab" href={item.path} target="_blank" rel="noopener noreferrer">
                  {item.label}
                </a>
              ) : (
                <Link key={item.path} className="hero-tab" to={item.path}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </RevealAnimation>

          <RevealAnimation delay={0.65} yOffset={12}>
            <div className="hero-primary-actions" aria-label="Primary actions">
              {isExternal(bookTalentLink) ? <a className="hero-primary-button hero-primary-button-light" href={bookTalentLink}>BOOK TALENT <span aria-hidden="true">↗</span></a> : <Link className="hero-primary-button hero-primary-button-light" to={bookTalentLink}>BOOK TALENT <span aria-hidden="true">↗</span></Link>}
              {isExternal(reachOutLink) ? <a className="hero-primary-button hero-primary-button-outline" href={reachOutLink}>REACH OUT <span aria-hidden="true">↗</span></a> : <Link className="hero-primary-button hero-primary-button-outline" to={reachOutLink}>REACH OUT <span aria-hidden="true">↗</span></Link>}
            </div>
          </RevealAnimation>

          <RevealAnimation delay={0.75} direction="none">
            <nav className="hero-social-links" aria-label="Follow Aurvee Group">
              <a href={siteContent.behance || companyDetails.behance} target="_blank" rel="noopener noreferrer" aria-label="Behance" title="Behance">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h8a4 4 0 0 1 1 7.9A4.2 4.2 0 0 1 11 21H3V5Zm4 3v3h3a1.5 1.5 0 0 0 0-3H7Zm0 6v4h3.5a2 2 0 0 0 0-4H7Zm9-6h5M16 15h6a4 4 0 0 0-8 0v1a4 4 0 0 0 7 2"/></svg>
              </a>
              <a href={siteContent.linkedin || companyDetails.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9v10M5 5v.01M10 19v-6a4 4 0 0 1 8 0v6M10 9v10"/></svg>
              </a>
              <a href={siteContent.instagram || companyDetails.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle className="hero-social-dot" cx="17.5" cy="6.5" r="1"/></svg>
              </a>
              <a href={siteContent.youtube || companyDetails.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" title="YouTube">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8A26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8Z"/><path d="m10 9 5 3-5 3z"/></svg>
              </a>
              <a href={siteContent.x || companyDetails.x} target="_blank" rel="noopener noreferrer" aria-label="X (Twitter)" title="X (Twitter)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4 19 20M19 4 5 20M5 4h4l10 16h-4L5 4Z"/></svg>
              </a>
              {showMoreSocials && <a href={siteContent.threads || companyDetails.threads} target="_blank" rel="noopener noreferrer" aria-label="Threads" title="Threads">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.2 11.1c-.4-4.2-2.6-6.3-6.2-6.3-4.1 0-6.5 2.8-6.5 7.2s2.4 7.2 6.5 7.2c3.2 0 5.2-1.8 5.2-4.5 0-2.1-1.4-3.5-3.7-3.5-2 0-3.2 1-3.2 2.5 0 1.2.9 2 2.2 2 1.8 0 3.2-1.5 3.2-3.8 0-2.1-.9-3.8-2.7-4.8"/></svg>
              </a>}
              {showMoreSocials && <a href={whatsappUrl(companyDetails.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.7a8 8 0 0 1-11.8 7L4 20l1.3-4A8 8 0 1 1 20 11.7Z"/><path d="M9 8.5c.5 2.6 2 4.1 4.6 4.8l1.1-1.1 2 1c-.2 1.4-1.2 2.2-2.6 2-3.7-.6-6.4-3.3-7-7-.2-1.4.6-2.4 2-2.6l1 2L9 8.5Z"/></svg>
              </a>}
              {showMoreSocials && <a href={siteContent.facebook || companyDetails.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 21v-8h3l.5-4H14V7c0-1.2.4-2 2-2h2V1.5c-.8-.1-1.8-.2-3-.2-3 0-5 1.8-5 5.2V9H7v4h3v8h4Z"/></svg>
              </a>}
              <button type="button" className="hero-social-more" onClick={() => setShowMoreSocials((visible) => !visible)} aria-expanded={showMoreSocials} aria-label={showMoreSocials ? 'Show fewer social links' : 'Show 3 more social links'}>
                {showMoreSocials ? '−' : '+3'}
              </button>
            </nav>
          </RevealAnimation>
        </div>
      </div>
    </section>
  );
}
