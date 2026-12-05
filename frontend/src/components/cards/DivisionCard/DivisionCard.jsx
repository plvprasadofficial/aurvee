import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import './DivisionCard.css';

export default function DivisionCard({
  id,
  name,
  tagline,
  image,
  link,
  external = false,
  cta = 'EXPLORE DIVISION',
  index = 0,
}) {
  return (
    <article className="division-card" id={`division-${id}`}>
      <div className="division-card-media">
        {image ? <img src={image} alt={name} className="division-card-image" loading="lazy" /> : <div className="division-card-image division-card-image-empty" role="img" aria-label={`${name} image coming soon`} />}
        <div className="division-card-overlay" />
      </div>

      <div className="division-card-content">
        <div className="division-card-header">
          <span className="eyebrow">{name}</span>
          <h3 className="division-card-tagline">{tagline}</h3>
        </div>

        <div className="division-card-footer">
          {external ? (
            <a href={link} target="_blank" rel="noopener noreferrer" className="division-card-cta">
              <span>{cta}</span>
              <ArrowUpRight size={18} className="cta-arrow" />
            </a>
          ) : (
            <Link to={link} className="division-card-cta">
              <span>{cta}</span>
              <ArrowUpRight size={18} className="cta-arrow" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
