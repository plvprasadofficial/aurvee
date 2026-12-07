import React from 'react';
import DivisionCard from '../../components/cards/DivisionCard/DivisionCard';
import RevealAnimation from '../../components/common/RevealAnimation/RevealAnimation';
import { useAuth } from '../../auth/AuthContext';
import { divisionPath } from '../../utils/divisionPaths';
import './Divisions.css';

export default function Divisions() {
  const { divisions: divisionsData } = useAuth();
  return (
    <div className="divisions-page-root">
      <section className="divisions-page-hero section">
        <div className="container">
          <RevealAnimation delay={0.1}>
            <span className="eyebrow">Creative Structure</span>
          </RevealAnimation>

          <RevealAnimation delay={0.25} yOffset={24}>
            <h1 className="divisions-hero-title">
              OUR CREATIVE<br />
              <span className="editorial-italic text-gold">DIVISIONS.</span>
            </h1>
          </RevealAnimation>

        </div>
      </section>

      {/* Division Cards List */}
      <section className="section divisions-list-section section-darker">
        <div className="container divisions-full-width">
          <div className="divisions-full-stack">
            {divisionsData.map((division, idx) => (
              <RevealAnimation key={division.id} delay={0.1} yOffset={30}>
                <DivisionCard
                  id={division.id}
                  name={division.name}
                  tagline={division.tagline}
                  image={division.heroImage}
                  link={divisionPath(division)}
                  external={division.external}
                  cta={division.cta}
                  index={idx}
                />
              </RevealAnimation>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
