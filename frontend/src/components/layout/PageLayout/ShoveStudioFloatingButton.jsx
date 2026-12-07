import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { useAuth } from '../../../auth/AuthContext';
import shoveLogo from '../../../assets/logos/shove.jpg';
import './ShoveStudioFloatingButton.css';

export default function ShoveStudioFloatingButton() {
  const { siteContent } = useAuth();
  const phone = String(siteContent.contactPhone || '').trim();
  const phoneHref = phone.replace(/[^+\d]/g, '');
  const whatsappLink = String(siteContent.whatsappLink || '').trim();
  const validWhatsappLink = /^https?:\/\//i.test(whatsappLink) ? whatsappLink : '';
  const configuredLink = String(siteContent.shoveButtonLink || '').trim();
  const destination = configuredLink
    ? (/^https?:\/\//i.test(configuredLink) ? configuredLink : `https://${configuredLink.replace(/^\/+/, '')}`)
    : '';
  const contents = <img src={shoveLogo} alt="" aria-hidden="true" />;
  return <div className="landing-contact-floats">
    {validWhatsappLink
      ? <a className="landing-contact-float" href={validWhatsappLink} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" title="Chat on WhatsApp"><MessageCircle size={19} /></a>
      : <button className="landing-contact-float" type="button" disabled aria-label="WhatsApp link not configured" title="Add the WhatsApp link in Account → Website Content"><MessageCircle size={19} /></button>}
    {phone && phoneHref
      ? <a className="landing-contact-float" href={`tel:${phoneHref}`} aria-label={`Call ${phone}`} title={`Call ${phone}`}><Phone size={18} /></a>
      : <button className="landing-contact-float" type="button" disabled aria-label="Call number not configured" title="Add the call phone number in Account → Website Content"><Phone size={18} /></button>}
    {destination
      ? <a className="shove-studio-float-button" href={destination} target="_blank" rel="noopener noreferrer" aria-label="Visit Shove website" title="Visit Shove website">{contents}</a>
      : <button className="shove-studio-float-button shove-studio-float-button-unconfigured" type="button" disabled aria-label="Shove website link not configured" title="Add the Shove button link in Website Content">{contents}</button>}
  </div>;
}
