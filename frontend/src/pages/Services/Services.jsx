import React, { useState } from 'react';
import SectionHeading from '../../components/common/SectionHeading/SectionHeading';
import ServiceCard from '../../components/cards/ServiceCard/ServiceCard';
import Button from '../../components/common/Button/Button';
import RevealAnimation from '../../components/common/RevealAnimation/RevealAnimation';
import { useAuth } from '../../auth/AuthContext';
import './Services.css';

export default function Services() {
  const [selectedGroup, setSelectedGroup] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const { services: serviceData } = useAuth();

  const groupKeys = ['ALL', ...serviceData.map((c) => c.category)];

  // Filter categories according to selected pill and query
  const displayedCategories = serviceData
    .filter((cat) => selectedGroup === 'ALL' || cat.category === selectedGroup)
    .map((cat) => {
      const filteredServices = cat.services.filter(
        (s) =>
          s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.shortDesc.toLowerCase().includes(searchQuery.toLowerCase())
      );
      return { ...cat, services: filteredServices };
    })
    .filter((cat) => cat.services.length > 0 || !searchQuery.trim());

  return (
    <div className="services-page-root">
      {/* Services Hero */}
      <section className="services-page-hero section">
        <div className="container">
          <RevealAnimation delay={0.1}>
            <span className="eyebrow">Capabilities & Directory</span>
          </RevealAnimation>

          <RevealAnimation delay={0.25} yOffset={24}>
            <h1 className="services-hero-title">
              THE RIGHT CRAFT FOR<br />
              THE RIGHT <span className="editorial-italic text-gold">STORY.</span>
            </h1>
          </RevealAnimation>

          <RevealAnimation delay={0.4} yOffset={20}>
            <p className="services-hero-lead">
              A comprehensive directory of our production capabilities across brand strategy,
              visual media, casting, cinema films, and studio facilities.
            </p>
          </RevealAnimation>
        </div>
      </section>

      {/* Filter and Search Bar */}
      <section className="services-filter-bar-section section-border-top section-border-bottom">
        <div className="container services-bar-container">
          <div className="services-filter-scroll">
            {groupKeys.map((group) => (
              <button
                key={group}
                type="button"
                className={`service-group-filter-btn ${selectedGroup === group ? 'filter-active' : ''}`}
                onClick={() => setSelectedGroup(group)}
              >
                {group}
              </button>
            ))}
          </div>

          <div className="services-search-wrap">
            <input
              type="text"
              placeholder="Search capabilities (e.g. Footwear, UGC, Film)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="services-search-input"
            />
          </div>
        </div>
      </section>

      {/* Grouped Service Sections */}
      <section className="section services-groups-display">
        <div className="container">
          {displayedCategories.length === 0 ? (
            <div className="services-empty-state">
              <p>No capabilities found matching "{searchQuery}".</p>
              <Button onClick={() => { setSearchQuery(''); setSelectedGroup('ALL'); }} variant="secondary" size="sm">
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="categories-stack">
              {displayedCategories.map((cat) => (
                <div key={cat.id} className="category-block" id={cat.id}>
                  <div className="category-block-header">
                    <div>
                      <span className="eyebrow">{cat.division}</span>
                      <h2 className="cat-block-title">{cat.category}</h2>
                    </div>
                    <p className="cat-block-subtitle">{cat.subtitle}</p>
                  </div>

                  <div className="category-services-grid">
                    {cat.services.length === 0 ? <p className="services-category-empty">Services will be added here.</p> : cat.services.map((service, index) => (
                      <RevealAnimation key={service.id} delay={0.06 * (index % 3)} yOffset={20}>
                        <ServiceCard service={service} index={index} />
                      </RevealAnimation>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Interactive Discovery Recommendation CTA */}
      <section className="section services-discovery-cta section-darker section-border-top">
        <div className="container text-center">
          <SectionHeading
            eyebrow="Guided Selection"
            title="WANT A CUSTOM RECOMMENDATION?"
            italicWord="let our discovery guide you."
            description="Instead of browsing individual services, our 60-second discovery flow selects the exact production mix for your brand."
            align="center"
          />
          <Button to="/#discovery" variant="primary" size="lg">
            Try Service Discovery
          </Button>
        </div>
      </section>
    </div>
  );
}
