import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import SectionHeading from '../../components/common/SectionHeading/SectionHeading';
import NotFound from '../NotFound/NotFound';
import MediaGallery from '../../components/common/MediaGallery/MediaGallery';
import './ProjectDetails.css';
import { useAuth } from '../../auth/AuthContext';

export default function ProjectDetails() {
  const { id } = useParams();
  const { portfolio: projectData } = useAuth();
  const projectIndex = projectData.findIndex(
    (p) => p.id === id || p.slug === id
  );

  if (projectIndex === -1) return <NotFound />;

  const project = projectData[projectIndex];
  const nextProject = projectData[(projectIndex + 1) % projectData.length];

  return (
    <div className="project-details-root">
      {/* Top Navigation Bar */}
      <div className="project-top-nav container">
        <Link to="/portfolio" className="back-link">
          <ArrowLeft size={16} />
          <span>Back to Selected Work</span>
        </Link>
        <span className="project-brand-pill">{project.brand}</span>
      </div>

      {/* Hero Header */}
      <section className="project-hero-header container">
          <div className="project-meta-row">
            <span className="eyebrow">{project.category}</span>
            <span className="meta-sep">•</span>
            <span className="project-div-name">{project.division}</span>
            <span className="meta-sep">•</span>
            <span className="project-year-name">{project.year}</span>
          </div>
          <h1 className="project-page-title">{project.title}</h1>
      </section>

      {/* Main Hero Media / Video */}
      <section className="project-main-media">
        {project.videoUrl ? (
          <video controls playsInline preload="metadata" className="project-hero-video" poster={project.image}>
            <source src={project.videoUrl} type="video/mp4" />
            YOUR BROWSER DOES NOT SUPPORT HTML VIDEO.
          </video>
        ) : (
          <img src={project.image} alt={project.title} className="project-hero-full-img" />
        )}
      </section>

      {/* Gallery of Secondary Captures */}
      {project.secondaryImages && project.secondaryImages.length > 0 && (
        <section className="section project-gallery-section section-darker section-border-bottom">
          <div className="project-gallery-heading container-narrow">
            <SectionHeading
              eyebrow="Visual Archive"
              title="STILL FRAMES &"
              italicWord="macro details."
            />

          </div>
          <MediaGallery items={project.secondaryImages.map((item, index) => typeof item === 'string' ? ({ src: item, alt: `${project.title} DETAIL ${index + 1}` }) : item)} label={`${project.title} VISUAL ARCHIVE`} />
        </section>
      )}

      {/* Next Project Strip */}
      <section className="next-project-strip">
        <div className="container">
          <div className="next-project-box">
            <span className="eyebrow">Next Case Study</span>
            <Link to={`/portfolio/${nextProject.id}`} className="next-project-link">
              <div className="next-meta">
                <span className="next-brand">{nextProject.brand}</span>
                <h2 className="next-title">{nextProject.title}</h2>
              </div>
              <div className="next-arrow-btn">
                <ArrowUpRight size={28} />
              </div>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
