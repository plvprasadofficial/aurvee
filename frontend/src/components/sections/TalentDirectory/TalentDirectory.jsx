import React, { useState } from 'react';
import { Search } from 'lucide-react';
import TalentCard from '../../cards/TalentCard/TalentCard';
import { useAuth } from '../../../auth/AuthContext';
import { talentCategories } from '../../../data/taxonomy';
import './TalentDirectory.css';

export default function TalentDirectory() {
  const { publicTalent: allTalent, categories } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const visibleTalent = allTalent
    .filter((person) => person.name.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    .filter((person) => activeCategory === 'All' || (person.categories || []).includes(activeCategory))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <section className="section talent-directory-section section-border-bottom" id="talent-directory">
      <div className="talent-directory-header">
        <div className="talent-directory-heading-row">
          <div>
            <span className="eyebrow">AURVEE TALENT / CASTING DIRECTORY</span>
            <h2 className="talent-directory-title">Find your face.</h2>
          </div>
          <p className="talent-directory-intro">A considered roster of people with presence, personality and a point of view.</p>
        </div>
        <div className="talent-directory-toolbar">
          <div className="talent-directory-filters" role="group" aria-label="Filter talent by category">
            {['All', ...(categories.length ? categories : talentCategories)].map((category) => (
              <button key={category} type="button" className={`talent-filter ${activeCategory === category ? 'talent-filter-active' : ''}`} onClick={() => setActiveCategory(category)} aria-pressed={activeCategory === category}>
                {category}
              </button>
            ))}
          </div>
          <div className="talent-directory-tools">
            <label className="talent-directory-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search the roster"
                aria-label="Search talent by name"
              />
            </label>
            <span className="talent-directory-result-count" aria-live="polite">
              {String(visibleTalent.length).padStart(2, '0')} PROFILES
            </span>
          </div>
        </div>
      </div>
      <div className="talent-directory-grid">
        {visibleTalent.map((person) => <TalentCard key={person.id} talent={person} />)}
      </div>
      {visibleTalent.length === 0 && <p className="talent-directory-empty">{activeCategory === 'All' ? 'No talent profiles yet.' : `No one in ${activeCategory} yet.`}</p>}
    </section>
  );
}
