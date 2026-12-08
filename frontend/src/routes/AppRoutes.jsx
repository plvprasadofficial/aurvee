import React, { lazy, Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import PageLayout from '../components/layout/PageLayout/PageLayout';
import Loader from '../components/common/Loader/Loader';

// Lazy-load pages for code splitting
const Home = lazy(() => import('../pages/Home/Home'));
const About = lazy(() => import('../pages/About/About'));
const Divisions = lazy(() => import('../pages/Divisions/Divisions'));
const Media = lazy(() => import('../pages/Media/Media'));
const Talent = lazy(() => import('../pages/Talent/Talent'));
const TalentProfile = lazy(() => import('../pages/TalentProfile/TalentProfile'));
const TalentRegistration = lazy(() => import('../pages/TalentRegistration/TalentRegistration'));
const Production = lazy(() => import('../pages/Production/Production'));
const Shove = lazy(() => import('../pages/Shove/Shove'));
const Services = lazy(() => import('../pages/Services/Services'));
const Portfolio = lazy(() => import('../pages/Portfolio/Portfolio'));
const ProjectDetails = lazy(() => import('../pages/ProjectDetails/ProjectDetails'));
const Contact = lazy(() => import('../pages/Contact/Contact'));
const Blog = lazy(() => import('../pages/Blog/Blog'));
const BlogPost = lazy(() => import('../pages/Blog/BlogPost'));
const NotFound = lazy(() => import('../pages/NotFound/NotFound'));
const Account = lazy(() => import('../pages/Account/Account'));
const DivisionRoute = lazy(() => import('../pages/DivisionRoute'));

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -8 },
};

const pageTransition = {
  duration: 0.4,
  ease: [0.16, 1, 0.3, 1],
};

function AnimatedPage({ children }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={pageTransition}
    >
      {children}
    </motion.div>
  );
}

export default function AppRoutes() {
  const location = useLocation();

  return (
    <PageLayout>
      <Suspense fallback={<Loader />}>
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<AnimatedPage><Home /></AnimatedPage>} />
            <Route path="/about" element={<AnimatedPage><About /></AnimatedPage>} />
            <Route path="/divisions" element={<AnimatedPage><Divisions /></AnimatedPage>} />
            <Route path="/media" element={<AnimatedPage><Media /></AnimatedPage>} />
            <Route path="/talent" element={<AnimatedPage><Talent /></AnimatedPage>} />
            <Route path="/talent/register" element={<AnimatedPage><TalentRegistration /></AnimatedPage>} />
            <Route path="/talent/:id" element={<AnimatedPage><TalentProfile /></AnimatedPage>} />
            <Route path="/production" element={<AnimatedPage><Production /></AnimatedPage>} />
            <Route path="/shove" element={<AnimatedPage><Shove /></AnimatedPage>} />
            <Route path="/services" element={<AnimatedPage><Services /></AnimatedPage>} />
            <Route path="/portfolio" element={<AnimatedPage><Portfolio /></AnimatedPage>} />
            <Route path="/portfolio/:id" element={<AnimatedPage><ProjectDetails /></AnimatedPage>} />
            <Route path="/contact" element={<AnimatedPage><Contact /></AnimatedPage>} />
            <Route path="/blog" element={<AnimatedPage><Blog /></AnimatedPage>} />
            <Route path="/blog/:id" element={<AnimatedPage><BlogPost /></AnimatedPage>} />
            <Route path="/account" element={<AnimatedPage><Account /></AnimatedPage>} />
            <Route path="/:divisionSlug" element={<AnimatedPage><DivisionRoute /></AnimatedPage>} />
            <Route path="*" element={<AnimatedPage><NotFound /></AnimatedPage>} />
          </Routes>
        </AnimatePresence>
      </Suspense>
    </PageLayout>
  );
}
