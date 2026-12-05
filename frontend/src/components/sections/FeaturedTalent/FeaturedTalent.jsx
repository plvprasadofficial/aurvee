import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import SectionHeading from '../../common/SectionHeading/SectionHeading';
import TalentCard from '../../cards/TalentCard/TalentCard';
import Button from '../../common/Button/Button';
import { useAuth } from '../../../auth/AuthContext';
import './FeaturedTalent.css';

export default function FeaturedTalent() {
  const { publicTalent: talentProfiles } = useAuth();
  return (
    <section className="section featured-talent-section section-border-bottom">
      <div className="container">
        <div className="featured-talent-heading">
          <SectionHeading
            eyebrow="The people behind the frame"
            title="TALENT, WITH"
            italicWord="presence."
            description="Models, actors, and creators selected for the character they bring to every story."
          />
          <Button to="/talent" variant="text" size="md" icon={false}>Explore the roster <ArrowUpRight size={16} /></Button>
        </div>
        <div className="featured-talent-grid">
          {talentProfiles.slice(0, 4).map((talent, index) => (
            <TalentCard key={talent.id} talent={talent} className={`featured-talent-item talent-offset-${index + 1}`} />
          ))}
        </div>
      </div>
    </section>
  );
}
