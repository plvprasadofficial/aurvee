import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import './TalentCard.css';

export default function TalentCard({ talent, className = '' }) {
  return <Link to={`/talent/${talent.id}`} className={`talent-card talent-card-private ${className}`}>
    <div className="talent-card-image-wrap">
      {talent.image && <img className="talent-card-image" src={talent.image} alt={`${talent.name} profile`} loading="lazy" />}
    </div>
    <div className="talent-card-caption">
      <h3 className="talent-card-name">{talent.name}</h3>
    </div>
    <span>Enquire to book <ArrowUpRight size={15} /></span>
  </Link>;
}
