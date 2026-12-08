import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { navigationLinks } from '../../../data/navigation';
import { companyDetails, PLV_INSTAGRAM_LINK } from '../../../config/company';
import { useAuth } from '../../../auth/AuthContext';
import { divisionPath } from '../../../utils/divisionPaths';
import './Footer.css';

export default function Footer() {
  const { divisions, siteContent } = useAuth();
  const divisionLinks = divisions.map((division) => ({ label: division.name, path: divisionPath(division), external: Boolean(division.external) }));
  const supportEmail = siteContent.contactEmail || companyDetails.email;
  const infoEmail = siteContent.infoEmail || '';
  const helloEmail = siteContent.helloEmail || '';
  const phone = siteContent.contactPhone || companyDetails.phone;
  const companyName = siteContent.companyName || 'AURVEE GROUP';
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer-root">
      <div className="container footer-main-container">
        {/* Top Call to Action Row */}
        <div className="footer-cta-row">
          <div>
            <span className="eyebrow">Ready to start?</span>
            <h2 className="footer-cta-title">
              Let's create something <span className="editorial-italic">that matters.</span>
            </h2>
          </div>
          <Link to="/contact" className="footer-large-cta-btn">
            <span>START A PROJECT</span>
            <ArrowUpRight size={22} />
          </Link>
        </div>

        {/* Navigation & Division Columns */}
        <div className="footer-grid">
          {/* Brand Info */}
          <div className="footer-col footer-col-brand">
            <Link to="/" className="footer-brand-logo">
              <svg className="footer-logo-image" viewBox="0 380 1080 360" role="img" aria-labelledby="footer-logo-title">
                <title id="footer-logo-title">AURVEE GROUP, ESTD 2024</title>
                <defs>
                  <mask id="footer-logo-year-mask" maskUnits="userSpaceOnUse" x="0" y="380" width="1080" height="360">
                    <rect x="0" y="380" width="1080" height="360" fill="white" />
                    <rect x="45" y="443" width="148" height="53" fill="black" />
                  </mask>
                </defs>
                <image href="/assets/icons/logo-transparent.png" x="0" y="0" width="1080" height="1080" mask="url(#footer-logo-year-mask)" />
                <text x="54" y="480" fill="currentColor" fontFamily="Arial, sans-serif" fontSize="25" fontWeight="400">ESTD 2024</text>
              </svg>
            </Link>
            <p className="footer-philosophy-snippet">
              A creative group for brands that refuse to blend in. We bring strategy,
              visuals, storytelling, and talent together to build brands people remember.
            </p>
            <div className="footer-direct-contact">
              {[infoEmail, supportEmail, helloEmail].filter(Boolean).map((email) => <a key={email} href={`mailto:${email}`} className="footer-contact-link">{email}</a>)}
              <a href={`tel:${phone.replace(/\s+/g, '')}`} className="footer-contact-link">{phone}</a>
              {siteContent.whatsappNumber && <a href={`https://wa.me/${siteContent.whatsappNumber.replace(/\D/g, '')}`} className="footer-contact-link">WhatsApp {siteContent.whatsappNumber}</a>}
            </div>
          </div>

          {/* Divisions */}
          <div className="footer-col">
            <h4 className="footer-col-title">Divisions</h4>
            <ul className="footer-list">
              {divisionLinks.map((div) => (
                <li key={div.path}>
                  {div.external ? (
                    <a href={div.path} target="_blank" rel="noopener noreferrer" className="footer-link">{div.label}</a>
                  ) : (
                    <Link to={div.path} className="footer-link">{div.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Navigation */}
          <div className="footer-col">
            <h4 className="footer-col-title">Navigation</h4>
            <ul className="footer-list">
              {navigationLinks.map((link) => (
                <li key={link.path}>
                  <Link to={link.path} className="footer-link">
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/#discovery" className="footer-link text-gold">
                  Service Discovery
                </Link>
              </li>
            </ul>
          </div>

          {/* Locations & Social */}
          <div className="footer-col">
            <h4 className="footer-col-title">Presence & Social</h4>
            <p className="footer-address">{[siteContent.studioAddress, siteContent.productionOfficeAddress].filter(Boolean).join(' · ') || companyDetails.address}</p>
            {siteContent.businessHours && <p className="footer-address">{siteContent.businessHours}</p>}
            <div className="footer-social-links">
              <a href={siteContent.instagram || companyDetails.instagram} target="_blank" rel="noopener noreferrer" className="footer-social-item">
                Instagram <ArrowUpRight size={14} />
              </a>
              <a href={siteContent.linkedin || companyDetails.linkedin} target="_blank" rel="noopener noreferrer" className="footer-social-item">
                LinkedIn <ArrowUpRight size={14} />
              </a>
              <a href={siteContent.youtube || companyDetails.youtube} target="_blank" rel="noopener noreferrer" className="footer-social-item">
                YouTube <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom-bar">
          <p className="copyright-text">
            © {currentYear} {companyName}. All rights reserved.
          </p>
          <p className="prototype-badge">Created by {PLV_INSTAGRAM_LINK ? <a href={PLV_INSTAGRAM_LINK} target="_blank" rel="noopener noreferrer">PLV Prasad <ArrowUpRight size={12} /></a> : <span>PLV Prasad</span>}</p>
        </div>
      </div>
    </footer>
  );
}
