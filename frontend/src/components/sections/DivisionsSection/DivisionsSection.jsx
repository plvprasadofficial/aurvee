import React from 'react';
import SectionHeading from '../../common/SectionHeading/SectionHeading';
import DivisionCard from '../../cards/DivisionCard/DivisionCard';
import RevealAnimation from '../../common/RevealAnimation/RevealAnimation';
import { useAuth } from '../../../auth/AuthContext';
import { divisionPath } from '../../../utils/divisionPaths';
import './DivisionsSection.css';

export default function DivisionsSection() {
  const { divisions: divisionsData } = useAuth();
  return (
    <section className="section divisions-section section-darker section-border-bottom" id="divisions">
      <div className="container">
        <SectionHeading
          eyebrow="Specialized Divisions"
          title="ONE GROUP."
          italicWord="FOUR CREATIVE WORLDS."
          description="Every discipline demands its own focus. We built dedicated divisions so you never have to compromise between strategy, cinema craft, talent, or studio space."
          align="center"
        />

        <div className="divisions-stack">
          {divisionsData.map((division, index) => (
            <RevealAnimation key={division.id} delay={0.1} yOffset={30}>
              <DivisionCard
                id={division.id}
                name={division.name}
                tagline={division.tagline}
                lead={division.lead}
                image={division.heroImage}
                services={division.services}
                link={divisionPath(division)}
                external={division.external}
                cta={division.cta}
                index={index}
              />
            </RevealAnimation>
          ))}
        </div>
      </div>
    </section>
  );
}
