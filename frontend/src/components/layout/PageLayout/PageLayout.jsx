import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import Navbar from '../Navbar/Navbar';
import MobileMenu from '../MobileMenu/MobileMenu';
import Footer from '../Footer/Footer';
import { useScrollToTop } from '../../../hooks/useScrollToTop';
import './PageLayout.css';
import Modal from '../../common/Modal/Modal';
import LoginDialog from '../../common/LoginDialog/LoginDialog';
import PasswordChangeDialog from '../../common/LoginDialog/PasswordChangeDialog';
import ShoveStudioFloatingButton from './ShoveStudioFloatingButton';
import { useAuth } from '../../../auth/AuthContext';

export default function PageLayout({ children }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const { pathname } = useLocation();
  const { loadError, currentUser } = useAuth();
  const isLandingPage = pathname === '/';
  useScrollToTop();
  useEffect(() => {
    const openLogin = () => setIsLoginOpen(true);
    window.addEventListener('aurvee:open-login', openLogin);
    return () => window.removeEventListener('aurvee:open-login', openLogin);
  }, []);

  return (
    <div className="page-layout-wrapper">
      {/* Subtle Analog Texture Grain */}
      <div className="film-grain-overlay" aria-hidden="true" />
      {loadError && <div role="status" className="backend-status-banner">The site could not connect to its content server. Please try again shortly.</div>}

      <Navbar
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        isMobileMenuOpen={isMobileMenuOpen}
      />

      {/* Fullscreen Mobile Drawer */}
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
      <Modal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} title="Sign in to your account">
        <LoginDialog onSuccess={() => setIsLoginOpen(false)} />
      </Modal>
      <Modal isOpen={Boolean(currentUser?.mustChangePassword)} dismissible={false} onClose={() => {}} title="Set your new password">
        <PasswordChangeDialog />
      </Modal>

      {/* Main Content Area */}
      <motion.main
        className="main-content-flow"
        initial={{ opacity: 0.82, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.main>

      {isLandingPage && <ShoveStudioFloatingButton />}

      {/* Site Footer */}
      {!isLandingPage && <Footer />}
    </div>
  );
}
