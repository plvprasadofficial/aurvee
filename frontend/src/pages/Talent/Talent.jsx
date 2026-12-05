import React from 'react';
import SectionHeading from '../../components/common/SectionHeading/SectionHeading';
import ProjectCard from '../../components/cards/ProjectCard/ProjectCard';
import RevealAnimation from '../../components/common/RevealAnimation/RevealAnimation';
import { useAuth } from '../../auth/AuthContext';
import TalentDirectory from '../../components/sections/TalentDirectory/TalentDirectory';
import '../DivisionPage.css';

export default function Talent() {
  const { portfolio: portfolioProjects } = useAuth();
  const relatedProjects = portfolioProjects.filter((project) => project.division === 'AURVEE TALENT');

  return (
    <div className="division-detail-root talent-page-root">
      <TalentDirectory />

      {relatedProjects.length > 0 && (
        <section className="section division-work-section section-border-bottom">
          <div className="division-work-container">
            <SectionHeading eyebrow="SELECTED WORK" title="TALENT IN FRAME" />
            <div className="division-work-grid visual-first-grid">
              {relatedProjects.map((project) => (
                <RevealAnimation key={project.id}>
                  <ProjectCard project={project} />
                </RevealAnimation>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
