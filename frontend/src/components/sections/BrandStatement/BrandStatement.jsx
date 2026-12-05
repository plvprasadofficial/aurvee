import React from 'react';
import RevealAnimation from '../../common/RevealAnimation/RevealAnimation';
import './BrandStatement.css';

export default function BrandStatement() {
  return (
    <section id="brand-statement" className="section brand-statement-section section-border-bottom">
      <div className="container">
        <div className="brand-statement-grid">
          <div className="statement-eyebrow-col">
            <RevealAnimation delay={0.1}>
                <span className="eyebrow">Our point of view</span>
              <p className="statement-subline">
                Independent thinking, considered craft, and a clear point of view.
              </p>
            </RevealAnimation>
          </div>

          <div className="statement-main-col">
            <RevealAnimation delay={0.2} yOffset={30}>
              <h2 className="statement-headline">
                WE DON'T JUST CREATE CONTENT.<br />
                <span className="editorial-italic statement-accent">WE BUILD BRANDS.</span>
              </h2>
            </RevealAnimation>

            <RevealAnimation delay={0.35} yOffset={24}>
              <div className="statement-paragraphs">
                <p className="statement-lead">
                  A brand is more than its identity, campaigns, or social presence. It is the connection people build with it.
                </p>
                <p className="statement-body">
                  Through creative strategy, visual storytelling, talent, and production, we help brands develop a distinct identity and meaningful presence.
                </p>
              </div>
            </RevealAnimation>

            <RevealAnimation delay={0.45} yOffset={20}>
              <div className="brand-signature">
                <img
                  className="brand-signature-logo"
                  src="/assets/icons/logo.jpg"
                  alt="AURVEE Group logo"
                  loading="lazy"
                />
                <div className="brand-signature-copy">
                  <span className="eyebrow">AURVEE GROUP · EST. 2026</span>
                  <p>Magazine. Media production. Branding.</p>
                  <span className="brand-signature-note">One creative vision, across every medium.</span>
                </div>
              </div>
            </RevealAnimation>

          </div>
        </div>
      </div>
    </section>
  );
}
