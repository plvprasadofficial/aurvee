import React from 'react';
import Button from '../../common/Button/Button';
import ProjectCard from '../../cards/ProjectCard/ProjectCard';
import SectionHeading from '../../common/SectionHeading/SectionHeading';
import { useAuth } from '../../../auth/AuthContext';
import '../DivisionPageShowcase.css';

export default function DivisionShowcase({ division, title, ctaLabel }) {
  const { portfolio: portfolioProjects } = useAuth();
  if (!division) return <main className="division-showcase-page"><section className="section"><div className="container"><span className="eyebrow">AURVEE GROUP</span><h1>Page content is being prepared.</h1></div></section></main>;
  const projects = portfolioProjects.filter((project) => project.divisionId === division.id || project.division === division.name);
  const contactDivision = encodeURIComponent(division.name);

  return (
    <div className="division-showcase-page">
      <section className="division-showcase-hero">
        {division.heroImage && <img src={division.heroImage} alt="" className="division-showcase-image" />}
        <div className="division-showcase-scrim" />
        <div className="division-showcase-copy">
          <span className="eyebrow">{division.name}</span>
          <h1>{title || division.tagline}</h1>
          <div className="division-showcase-actions">
            <Button to="#selected-work" variant="primary" size="lg">VIEW WORK</Button>
            <Button to={`/contact?division=${contactDivision}`} variant="secondary" size="lg">{ctaLabel || 'ENQUIRE'}</Button>
          </div>
        </div>
      </section>

      {(division.lead || division.description) && <section className="section division-showcase-description"><div className="container-narrow">{division.lead && <p className="body-paragraph-lg">{division.lead}</p>}{division.description && <p className="body-paragraph">{division.description}</p>}</div></section>}

      <section className="section division-showcase-work" id="selected-work">
          <div className="division-showcase-heading container-narrow">
            <SectionHeading eyebrow={division.name} title="SELECTED WORK" />
          </div>
          {projects.length ? <div className="division-showcase-grid">{projects.map((project) => <ProjectCard key={project.id} project={project} />)}</div> : <p className="division-showcase-empty">Selected work is being prepared.</p>}
        </section>
    </div>
  );
}
