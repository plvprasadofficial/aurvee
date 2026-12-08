import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MessageCircle, Phone } from 'lucide-react';
import Button from '../../components/common/Button/Button';
import NotFound from '../NotFound/NotFound';
import { useAuth } from '../../auth/AuthContext';
import './TalentProfile.css';

export default function TalentProfile() {
  const { id } = useParams();
  const { publicTalent, currentUser, users } = useAuth();
  const talent = publicTalent.find((person) => String(person.id) === id);
  if (!talent) return <NotFound />;
  const profile = talent.profile || {};
  const isTeamViewer = ['admin', 'manager'].includes(currentUser?.role);
  const teamRecord = isTeamViewer ? users.find((person) => String(person.id) === id && person.role === 'talent') : null;
  const privateProfile = teamRecord?.profile || {};
  const email = teamRecord?.email || '';
  const whatsapp = String(privateProfile.whatsapp || privateProfile.whatsappNumber || privateProfile.phone || '').trim();
  const mobile = String(privateProfile.phone || privateProfile.mobile || whatsapp).trim();
  const phoneHref = (value) => value.replace(/[^+\d]/g, '');
  const whatsappDigits = whatsapp.replace(/\D/g, '');
  const formattedHeight = profile.height || (profile.heightFeet && profile.heightCm ? `${profile.heightFeet}'${profile.heightInches || 0}" / ${profile.heightCm} cm` : '');
  let portfolioSummary = profile.portfolioLinks || profile.showreelLinks;
  try { const links = JSON.parse(portfolioSummary); if (Array.isArray(links)) portfolioSummary = links.map((link) => `${link.type}: ${link.url}`).join(' · '); } catch { /* legacy free-text portfolio value */ }
  const facts = [
    ['Age', profile.age], ['Playing age', profile.playingAge], ['Gender / pronouns', profile.genderPronouns],
    ['Height', formattedHeight], ['Weight', profile.weight || (profile.weightKg ? `${profile.weightKg} kg` : '')],
    ['Bust', profile.bust], ['Waist', profile.waist], ['Hips', profile.hips], ['Chest', profile.chest], ['Inseam', profile.inseam], ['Neck', profile.neck],
    ['Dress / clothing size', profile.clothingSize], ['Shirt size', profile.shirtSize], ['Pant size · waist inches', profile.pantSize], ['Shoe size · UK', profile.shoeSize],
    ['Skin tone', profile.skinTone], ['Eye color', profile.eyeColor], ['Hair', profile.hair], ['Based in', talent.location],
    ['Languages', profile.languages], ['Role', profile.primaryRole], ['Experience', profile.yearsExperience || profile.experience],
    ['Expertise', profile.expertise || profile.interestedShootCategories], ['Portfolio / social links', portfolioSummary],
    ['Camera gear', profile.cameraGear || profile.cameraSystems], ['Lighting', profile.lightingEquipment || profile.lightingCrew],
    ['Post-production', profile.postProduction], ['Selected clients / credits', profile.pastClients || profile.credits],
    ['Skin and hair expertise', profile.skinHairVersatility], ['Kit and hygiene', profile.kitHygiene],
  ].filter(([, value]) => value);
  const hasFourPhotoProfile = (talent.categories || []).some((category) => /model|actor|creator/i.test(category));
  const photoLabels = hasFourPhotoProfile ? ['Side profile', 'Mid-length', 'Full-body'] : [];
  return <main className="talent-profile-page"><div className="container talent-profile-topline"><Link to="/talent" className="talent-profile-back"><ArrowLeft size={16} /> Back to talent</Link><span className="eyebrow">Aurvee Talent</span></div>
    <section className="container talent-profile-intro">
      <div className="talent-profile-portrait">{talent.image ? <img src={talent.image} alt={talent.name} className="talent-profile-hero-image" /> : <div className="talent-profile-image-placeholder" aria-hidden="true" />}</div>
      <div className="talent-profile-intro-copy"><span className="eyebrow">{(talent.categories || []).join(' · ') || 'Talent'}</span><div className="talent-profile-title-block"><h1 className="talent-profile-name">{talent.name}</h1>{profile.bio && <p className="talent-profile-summary">{profile.bio}</p>}<Button to={`/contact?type=booking&talent=${encodeURIComponent(talent.name)}`} variant="primary" size="md">Enquire to book</Button></div>
        {facts.length > 0 && <dl className="talent-profile-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
        {isTeamViewer && <aside className="talent-profile-admin-contact" aria-label="Private contact details for administrators and managers"><div className="talent-profile-admin-contact-heading"><span className="eyebrow">TEAM ONLY</span><h2>Private contact details</h2></div>
          {email && <a href={`mailto:${email}`}><Mail size={17} /><span>Email</span><strong>{email}</strong></a>}
          {whatsapp && whatsappDigits && <a href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} /><span>WhatsApp</span><strong>{whatsapp}</strong></a>}
          {mobile && phoneHref(mobile) && <a href={`tel:${phoneHref(mobile)}`}><Phone size={17} /><span>Mobile</span><strong>{mobile}</strong></a>}
        </aside>}
      </div>
    </section>
    {(talent.gallery || []).length > 0 && <section className="section talent-profile-gallery-section"><div className="container"><div className="talent-profile-gallery-heading"><div><span className="eyebrow">Selected images</span><h2>{hasFourPhotoProfile ? 'Profile photos' : 'Portfolio'}</h2></div></div><div className="talent-profile-public-gallery">{talent.gallery.map((image, index) => <figure key={`${index}-${image}`}><img src={image} alt={`${talent.name} ${photoLabels[index] || `portfolio image ${index + 1}`}`} loading="lazy" />{photoLabels[index] && <figcaption>{photoLabels[index]}</figcaption>}</figure>)}</div></div></section>}
  </main>;
}
