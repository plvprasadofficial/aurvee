import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import TalentCard from '../../cards/TalentCard/TalentCard';
import { useAuth } from '../../../auth/AuthContext';
import { talentCategories } from '../../../data/taxonomy';
import './TalentDirectory.css';

export default function TalentDirectory() {
  const { publicTalent: allTalent, categories } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => typeof window === 'undefined' || window.innerWidth > 1050 ? 12 : window.innerWidth > 700 ? 8 : 4);
  const visibleTalent = allTalent
    .filter((person) => person.name.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    .filter((person) => activeCategory === 'All' || (person.categories || []).includes(activeCategory))
    .sort((a, b) => a.name.localeCompare(b.name));
  const pageCount = Math.ceil(visibleTalent.length / pageSize);
  const pageTalent = visibleTalent.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    const updatePageSize = () => setPageSize(window.innerWidth > 1050 ? 12 : window.innerWidth > 700 ? 8 : 4);
    window.addEventListener('resize', updatePageSize);
    return () => window.removeEventListener('resize', updatePageSize);
  }, []);

  useEffect(() => setPage(1), [searchQuery, activeCategory, pageSize]);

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
        {pageTalent.map((person) => <TalentCard key={person.id} talent={person} />)}
      </div>
      {visibleTalent.length === 0 && <p className="talent-directory-empty">{activeCategory === 'All' ? 'No talent profiles yet.' : `No one in ${activeCategory} yet.`}</p>}
      {pageCount > 1 && <nav className="directory-pagination" aria-label="Talent pages">
        <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>Previous</button>
        <span aria-live="polite">Page {page} of {pageCount}</span>
        <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount}>Next</button>
      </nav>}
    </section>
  );
}
