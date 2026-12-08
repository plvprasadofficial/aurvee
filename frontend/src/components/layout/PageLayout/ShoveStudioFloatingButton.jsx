import React from 'react';
import { Phone } from 'lucide-react';
import { useAuth } from '../../../auth/AuthContext';
import shoveLogo from '../../../assets/logos/shove.jpg';
import './ShoveStudioFloatingButton.css';

function WhatsAppIcon() {
  return <svg className="whatsapp-brand-icon" viewBox="0 0 24 24" role="img" aria-hidden="true">
    <path d="M20.4 11.7a8.4 8.4 0 0 1-12.4 7.4L4 20l1-3.8a8.4 8.4 0 1 1 15.4-4.5Z" />
    <path d="M9 8.3c.2 2.7 2.5 5 5.2 5.4l1.1-1.1 2 1c-.2 1.5-1.1 2.3-2.7 2.1-3.4-.6-6.1-3.3-6.7-6.7-.2-1.5.6-2.5 2.1-2.7l1 2L9 8.3Z" />
  </svg>;
}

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
      ? <a className="landing-contact-float landing-contact-float-whatsapp" href={validWhatsappLink} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" title="Chat on WhatsApp"><WhatsAppIcon /></a>
      : <button className="landing-contact-float landing-contact-float-whatsapp" type="button" disabled aria-label="WhatsApp link not configured" title="Add the WhatsApp link in Account → Website Content"><WhatsAppIcon /></button>}
    {phone && phoneHref
      ? <a className="landing-contact-float landing-contact-float-call" href={`tel:${phoneHref}`} aria-label={`Call ${phone}`} title={`Call ${phone}`}><Phone size={18} /></a>
      : <button className="landing-contact-float landing-contact-float-call" type="button" disabled aria-label="Call number not configured" title="Add the call phone number in Account → Website Content"><Phone size={18} /></button>}
    {destination
      ? <a className="shove-studio-float-button" href={destination} target="_blank" rel="noopener noreferrer" aria-label="Visit Shove website" title="Visit Shove website">{contents}</a>
      : <button className="shove-studio-float-button shove-studio-float-button-unconfigured" type="button" disabled aria-label="Shove website link not configured" title="Add the Shove button link in Website Content">{contents}</button>}
  </div>;
}
