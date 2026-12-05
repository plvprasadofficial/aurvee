import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProjectCard from '../../components/cards/ProjectCard/ProjectCard';
import Modal from '../../components/common/Modal/Modal';
import RevealAnimation from '../../components/common/RevealAnimation/RevealAnimation';
import { PLV_PORTFOLIO_LINK } from '../../config/company';
import { useAuth } from '../../auth/AuthContext';
import { portfolioCategories as defaultPortfolioCategories } from '../../data/taxonomy';
import './Portfolio.css';

export default function Portfolio() {
  const [searchParams] = useSearchParams();
  const requestedCategory = searchParams.get('category');
  const [activeCategory, setActiveCategory] = useState(requestedCategory || 'All');
  const [selectedVideoProject, setSelectedVideoProject] = useState(null);
  const { portfolio: projectData } = useAuth();
  const portfolioCategories = ['All', ...new Set([...defaultPortfolioCategories, ...projectData.map((project) => project.category).filter(Boolean)])];

  const filteredProjects = [...projectData].sort((a, b) => Number(Boolean(b.featuredPinned)) - Number(Boolean(a.featuredPinned))).filter((project) => {
    if (activeCategory === 'All') return true;
    const category = activeCategory === 'Product shoots' ? 'Product' : activeCategory;
    return project.category.toLowerCase() === category.toLowerCase();
  });

  return (
    <div className="portfolio-page-root">
      {/* Portfolio Hero */}
      <section className="portfolio-page-hero section">
        <div className="container">
          <RevealAnimation delay={0.1}>
            <span className="eyebrow">Selected Work / Archive</span>
          </RevealAnimation>

          <RevealAnimation delay={0.25} yOffset={24}>
            <h1 className="portfolio-hero-title">
              CAMPAIGNS.<br />
              <span className="editorial-italic text-gold">IN FRAME.</span>
            </h1>
          </RevealAnimation>

          {PLV_PORTFOLIO_LINK && <a
            className="portfolio-credit-link"
            href={PLV_PORTFOLIO_LINK}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Portfolio by PLV"
          >
            BUILT BY PLV <span aria-hidden="true">↗</span>
          </a>}

        </div>
      </section>

      {/* Filter Bar */}
      <section className="portfolio-filter-strip section-border-top section-border-bottom">
        <div className="container">
          <div className="portfolio-filter-buttons">
            {portfolioCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`portfolio-pill-btn ${activeCategory === cat ? 'pill-active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Projects Grid */}
      <section className="section portfolio-grid-section">
        <div className="portfolio-grid-full-width">
          <div className="portfolio-editorial-grid">
            {filteredProjects.map((project, index) => (
              <RevealAnimation key={project.id} delay={0.06 * (index % 2)} yOffset={24}>
                <ProjectCard
                  project={project}
                  onVideoClick={(p) => setSelectedVideoProject(p)}
                />
              </RevealAnimation>
            ))}
          </div>
        </div>
      </section>

      {/* Video Modal Player */}
      <Modal
        isOpen={Boolean(selectedVideoProject)}
        onClose={() => setSelectedVideoProject(null)}
        title={selectedVideoProject ? `${selectedVideoProject.title} — ${selectedVideoProject.brand}` : ''}
      >
        {selectedVideoProject && (
          <div className="portfolio-video-modal">
            <video
              controls
              autoPlay
              playsInline
              className="modal-video-element"
              poster={selectedVideoProject.image}
            >
              <source src={selectedVideoProject.videoUrl} type="video/mp4" />
              Your browser does not support HTML5 video.
            </video>
            <div className="modal-meta-box">
              <span className="eyebrow">{selectedVideoProject.category} · {selectedVideoProject.division}</span>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
}
