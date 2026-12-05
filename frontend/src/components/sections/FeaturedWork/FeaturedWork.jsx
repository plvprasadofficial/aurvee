import React, { useState } from 'react';
import SectionHeading from '../../common/SectionHeading/SectionHeading';
import ProjectCard from '../../cards/ProjectCard/ProjectCard';
import Modal from '../../common/Modal/Modal';
import Button from '../../common/Button/Button';
import RevealAnimation from '../../common/RevealAnimation/RevealAnimation';
import { useAuth } from '../../../auth/AuthContext';
import './FeaturedWork.css';

export default function FeaturedWork() {
  const { portfolio } = useAuth();
  const portfolioProjects = portfolio;
  const portfolioCategories = ['All', ...new Set(portfolio.map((project) => project.category).filter(Boolean))];
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedVideoProject, setSelectedVideoProject] = useState(null);

  // Filter projects by category
  const filteredProjects = portfolioProjects.filter((project) => {
    if (activeCategory === 'All') return true;
    const category = activeCategory === 'Product shoots' ? 'Product' : activeCategory;
    return project.category.toLowerCase() === category.toLowerCase();
  });

  return (
    <section className="section featured-work-section section-border-bottom" id="work">
      <div className="container">
        {/* Section Heading */}
        <div className="featured-work-top-bar">
          <SectionHeading
            eyebrow="Selected Work / Portfolio"
            title="THE PORTFOLIO"
            italicWord="in focus."
            description="A curated selection of advertising, brand campaigns, fashion, e-commerce, product, corporate, and event projects."
          />

          <Button to="/portfolio" variant="secondary" size="md">
            View All Projects
          </Button>
        </div>

        {/* Category Filter Pills */}
        <div className="portfolio-filters-container">
          <div className="portfolio-filters-scroll">
            {portfolioCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-btn ${activeCategory === cat ? 'filter-btn-active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid of Projects */}
        <div className="featured-work-grid">
          {filteredProjects.slice(0, 6).map((project, index) => (
            <RevealAnimation key={project.id} delay={0.08 * (index % 3)} yOffset={24}>
              <ProjectCard
                project={project}
                onVideoClick={(p) => setSelectedVideoProject(p)}
              />
            </RevealAnimation>
          ))}
        </div>

        {/* Video Preview Modal */}
        <Modal
          isOpen={Boolean(selectedVideoProject)}
          onClose={() => setSelectedVideoProject(null)}
          title={selectedVideoProject ? `${selectedVideoProject.title} — ${selectedVideoProject.brand}` : ''}
        >
          {selectedVideoProject && (
            <div className="video-modal-content">
              <video
                controls
                autoPlay
                playsInline
                className="modal-video-player"
                poster={selectedVideoProject.image}
              >
                <source src={selectedVideoProject.videoUrl} type="video/mp4" />
                Your browser does not support HTML5 video.
              </video>
              <div className="modal-video-meta">
                <span className="eyebrow">{selectedVideoProject.category} • {selectedVideoProject.division}</span>
                <p className="modal-video-desc">{selectedVideoProject.brief}</p>
                <Button
                  to={`/portfolio/${selectedVideoProject.id}`}
                  variant="primary"
                  size="sm"
                  onClick={() => setSelectedVideoProject(null)}
                >
                  Read Full Case Study
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </section>
  );
}
