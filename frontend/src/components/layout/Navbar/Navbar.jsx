import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useMatch } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Menu, X, ChevronDown } from 'lucide-react';
import { useScrollProgress } from '../../../hooks/useScrollProgress';
import { useAuth } from '../../../auth/AuthContext';
import { divisionPath } from '../../../utils/divisionPaths';
import './Navbar.css';

export default function Navbar({ onOpenMobileMenu, isMobileMenuOpen }) {
  const { isScrolled } = useScrollProgress();
  const location = useLocation();
  const [isDivisionsDropdownOpen, setIsDivisionsDropdownOpen] = useState(false);
  const divisionsDropdownRef = useRef(null);
  const isDivisionsRouteActive = Boolean(useMatch('/divisions'));

  const isHomePage = location.pathname === '/';
  const { currentUser, divisions } = useAuth();
  const divisionLinks = divisions.map((division) => ({ label: division.name, path: divisionPath(division), desc: division.tagline, external: Boolean(division.external) }));
  const isDarkHeroState = isHomePage && !isScrolled;

  useEffect(() => {
    if (!isDivisionsDropdownOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!divisionsDropdownRef.current?.contains(event.target)) {
        setIsDivisionsDropdownOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsDivisionsDropdownOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDivisionsDropdownOpen]);

  return (
    <header className={`navbar-header ${isHomePage ? 'navbar-home' : ''} ${isDarkHeroState ? 'navbar-transparent-dark-hero' : 'navbar-scrolled'}`}>
      <div className="container navbar-container">
        {/* Brand Logo - Transparent without background box */}
        <Link to="/" className="navbar-brand" aria-label="AURVEE GROUP Homepage">
          <motion.svg
            layoutId="aurvee-logo"
            className="navbar-logo-image"
            viewBox="0 0 1030 312"
            role="img"
            aria-labelledby="navbar-logo-title"
          >
            <title id="navbar-logo-title">AURVEE GROUP, ESTD 2024 — MAGAZINE, MEDIA PRODUCTION, BRANDING</title>
            <defs>
              <mask id="navbar-logo-year-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1030" height="312">
                <rect x="0" y="0" width="1030" height="312" fill="white" />
                <rect x="43" y="36" width="175" height="48" fill="black" />
              </mask>
            </defs>
            <image
              href={isDarkHeroState ? '/assets/icons/logo-navbar-white.png' : '/assets/icons/logo-navbar.png'}
              x="0"
              y="0"
              width="1030"
              height="312"
              mask="url(#navbar-logo-year-mask)"
            />
            <text
              x="53"
              y="70"
              fill={isDarkHeroState ? '#fff' : '#171717'}
              fontFamily="Arial, sans-serif"
              fontSize="25"
              fontWeight="600"
            >
              ESTD 2024
            </text>
          </motion.svg>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="navbar-nav-desktop" aria-label="Main Navigation">
          <ul className="nav-links-list">
            <li>
              <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/portfolio"
                className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              >
                Portfolio
              </NavLink>
            </li>

            {/* Divisions Dropdown */}
            <li className="nav-item-dropdown" ref={divisionsDropdownRef} onMouseEnter={() => setIsDivisionsDropdownOpen(true)} onMouseLeave={() => setIsDivisionsDropdownOpen(false)}>
              <button
                type="button"
                className={`nav-link nav-dropdown-trigger ${isDivisionsRouteActive ? 'nav-link-active' : ''}`}
                aria-haspopup="true"
                aria-expanded={isDivisionsDropdownOpen}
                aria-controls="divisions-dropdown-menu"
                onClick={() => setIsDivisionsDropdownOpen((isOpen) => !isOpen)}
              >
                <span>Divisions</span>
                <ChevronDown size={14} className={`dropdown-icon ${isDivisionsDropdownOpen ? 'icon-rotated' : ''}`} />
              </button>

              {isDivisionsDropdownOpen && (
                <div className="divisions-dropdown-menu" id="divisions-dropdown-menu">
                  {divisionLinks.map((div) => div.external ? (
                    <a href={div.path} target="_blank" rel="noopener noreferrer" key={div.path} className="dropdown-item" onClick={() => setIsDivisionsDropdownOpen(false)}>
                      <span className="dropdown-item-title">{div.label}</span>
                      <span className="dropdown-item-desc">{div.desc}</span>
                    </a>
                  ) : (
                    <Link to={div.path} key={div.path} className="dropdown-item" onClick={() => setIsDivisionsDropdownOpen(false)}>
                      <span className="dropdown-item-title">{div.label}</span>
                      <span className="dropdown-item-desc">{div.desc}</span>
                    </Link>
                  ))}
                  <div className="dropdown-divider" />
                  <Link
                    to="/divisions"
                    className="dropdown-item dropdown-item-all"
                    onClick={() => setIsDivisionsDropdownOpen(false)}
                  >
                    View All Divisions →
                  </Link>
                </div>
              )}
            </li>

            <li>
              <NavLink
                to="/talent"
                className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              >
                Talent
              </NavLink>
            </li>

            <li>
              <NavLink
                to="/services"
                className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              >
                Services
              </NavLink>
            </li>

            <li>
              <NavLink
                to="/about"
                className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              >
                About
              </NavLink>
            </li>

            <li>
              <NavLink
                to="/contact"
                className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              >
                Contact
              </NavLink>
            </li>

            <li>
              <NavLink to="/blog" className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
                Blogs
              </NavLink>
            </li>
          </ul>
        </nav>

        {/* Right Action & Mobile Toggle */}
        <div className="navbar-actions">
          {currentUser ? <Link to="/account" className="navbar-account-link">Profile</Link> : <button type="button" className="navbar-login-button" onClick={() => window.dispatchEvent(new Event('aurvee:open-login'))}>Login / Register</button>}
          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={onOpenMobileMenu}
            aria-label={isMobileMenuOpen ? 'Close Menu' : 'Open Menu'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
    </header>
  );
}
