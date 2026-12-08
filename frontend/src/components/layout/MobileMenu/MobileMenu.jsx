import React, { useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { X, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { companyDetails } from '../../../config/company';
import { useAuth } from '../../../auth/AuthContext';
import { divisionPath } from '../../../utils/divisionPaths';
import Button from '../../common/Button/Button';
import './MobileMenu.css';

export default function MobileMenu({ isOpen, onClose }) {
  const { currentUser, divisions, siteContent } = useAuth();
  const divisionLinks = divisions.map((division) => ({ label: division.name, path: divisionPath(division), external: Boolean(division.external) }));
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Portfolio', path: '/portfolio' },
    { label: 'Divisions', path: '/divisions' },
    { label: 'Talent', path: '/talent' },
    { label: 'Services', path: '/services' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
    { label: 'Blogs', path: '/blog' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="mobile-menu-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="mobile-menu-header">
            <Link to="/" onClick={onClose} className="mobile-brand">
              <img className="mobile-logo-image" src="/assets/icons/logo-navbar.png" alt="AURVEE Group homepage" />
            </Link>
            <button
              type="button"
              className="mobile-close-btn"
              onClick={onClose}
              aria-label="Close navigation"
            >
              <X size={26} />
            </button>
          </div>

          <div className="mobile-menu-content">
            <nav className="mobile-nav-links">
              {navLinks.map((link, index) => (
                <motion.div
                  key={link.path}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 * index, duration: 0.3 }}
                >
                  <NavLink
                    to={link.path}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `mobile-link ${isActive ? 'mobile-link-active' : ''}`
                    }
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight size={20} className="mobile-link-arrow" />
                  </NavLink>
                </motion.div>
              ))}
            </nav>

            {/* Quick Divisions Grid */}
            <div className="mobile-divisions-block">
              <span className="mobile-block-title">Divisions</span>
              <div className="mobile-divisions-list">
                {divisionLinks.map((div) => div.external ? (
                  <a href={div.path} key={div.path} target="_blank" rel="noopener noreferrer" onClick={onClose} className="mobile-div-pill">
                    {div.label}
                  </a>
                ) : (
                  <Link to={div.path} key={div.path} onClick={onClose} className="mobile-div-pill">
                    {div.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mobile-menu-footer">
            {currentUser ? <Button to="/account" onClick={onClose} variant="secondary" size="md" className="mobile-cta-full">Open Profile</Button> : <Button onClick={() => { onClose(); window.dispatchEvent(new Event('aurvee:open-login')); }} variant="secondary" size="md" className="mobile-cta-full">Login / Register</Button>}
              <Button
                to="/contact"
                onClick={onClose}
                variant="primary"
                size="md"
                className="mobile-cta-full"
              >
                Start a Project
              </Button>

              <div className="mobile-contact-line">
                <span>{siteContent.contactEmail || companyDetails.email}</span>
                <span>{siteContent.contactPhone || companyDetails.phone}</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
