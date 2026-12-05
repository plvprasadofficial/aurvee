import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import Button from '../../components/common/Button/Button';
import NotFound from '../NotFound/NotFound';
import { useAuth } from '../../auth/AuthContext';
import './TalentProfile.css';

export default function TalentProfile() {
  const { id } = useParams();
  const { publicTalent, siteContent } = useAuth();
  const talent = publicTalent.find((person) => String(person.id) === id);
  if (!talent) return <NotFound />;
  const email = siteContent.contactEmail || 'hello@aurveegroup.com';
  const bookingMail = `mailto:${email}?subject=${encodeURIComponent(`Booking enquiry — ${talent.name}`)}`;
  return <main className="talent-profile-page talent-profile-private"><div className="container talent-profile-topline"><Link to="/talent" className="talent-profile-back"><ArrowLeft size={16} /> Back to talent</Link><span className="eyebrow">AURVEE TALENT</span></div><section className="container talent-profile-private-card"><span className="eyebrow">Available to book</span><h1 className="talent-profile-name">{talent.name}</h1><Button href={bookingMail} variant="primary" size="md">Enquire to book <ArrowUpRight size={16} /></Button></section></main>;
}
