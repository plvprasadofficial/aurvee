import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Play } from 'lucide-react';
import './ProjectCard.css';

export default function ProjectCard({
  project,
  onVideoClick,
}) {
  const { id, title, brand, category, year, image, videoUrl, division } = project;
  const [isHovered, setIsHovered] = useState(false);

  return (
    <article
      className="project-card"
      data-photo-treatment={project.photoTreatment || 'monochrome'}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Link to={`/portfolio/${id}`} className="project-card-link-wrapper">
        <div className="project-card-media">
          <img
            src={image}
            alt={`${title} — ${brand}`}
            className="project-card-image"
            loading="lazy"
          />

          <div className="project-card-scrim" />

          {/* Quick Play Trigger if video is available */}
          {videoUrl && onVideoClick && (
            <button
              type="button"
              className="project-card-play-btn"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onVideoClick(project);
              }}
              aria-label={`Preview film for ${title}`}
            >
              <Play size={16} fill="currentColor" />
            </button>
          )}

          <div className="project-card-top-tags">
            <span className="project-card-brand">{brand}</span>
            <span className="project-card-year">{year}</span>
          </div>

          <div className="project-card-bottom-info">
            <div className="project-card-meta">
              <span className="project-card-category">{category}</span>
              <span className="meta-separator">•</span>
              <span className="project-card-division">{division}</span>
            </div>
            <h3 className="project-card-title">{title}</h3>
            <span className="project-view-indicator">
              <span>OPEN</span>
              <ArrowUpRight size={14} className="view-arrow" />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
