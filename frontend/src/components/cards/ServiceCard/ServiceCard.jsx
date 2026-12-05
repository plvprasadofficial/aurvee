import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import './ServiceCard.css';

export default function ServiceCard({
  service,
  index = 0,
}) {
  const { id, name, division, shortDesc, deliverables = [] } = service;
  const displayNumber = String(index + 1).padStart(2, '0');

  return (
    <div className="service-card" id={`service-${id}`}>
      <div className="service-card-inner">
        <div className="service-card-face service-card-front">
          <div className="service-card-top">
            <span className="service-number">{displayNumber}</span>
            <span className="service-division-badge">{division}</span>
          </div>
          <div className="service-card-main">
            <h3 className="service-name">{name}</h3>
            <span className="service-card-hint">Hover to discover ↻</span>
          </div>
        </div>
        <div className="service-card-face service-card-back">
          <span className="service-division-badge">{division}</span>
          <p className="service-desc">{shortDesc}</p>
          {deliverables.length > 0 && <ul className="service-card-deliverables">
            {deliverables.slice(0, 3).map((item) => <li key={item}>{item}</li>)}
          </ul>}
          <Link to={`/contact?service=${encodeURIComponent(name)}`} className="service-inquire-link">
            <span>Enquire for this</span><ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
